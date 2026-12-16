import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/tab-chat.md, step 3): "Let it act" turns a page into a room whose
// chat floats over the page; the window switches to quick answers, shrinks to a pill, unfolds to
// the left, and folds back. A fake `claude` plays the agent; no model is called.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const T = { timeout: 30_000 }

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-tab-chat-room-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

function servePage(): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Acme pricing</title><h1>Plans</h1><p>Team costs 8 dollars.</p>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

/** Whether one box sits inside another, give or take a few pixels. */
async function inside(inner: Locator, outer: Locator): Promise<boolean> {
  // A short wait: a chat folded away has no box, and that is an answer, not a hang.
  const a = await inner.boundingBox({ timeout: 1000 }).catch(() => null)
  const b = await outer.boundingBox({ timeout: 1000 }).catch(() => null)
  if (!a || !b || a.width < 50 || a.height < 50) {
    return false
  }
  const slack = 4
  return (
    a.x >= b.x - slack &&
    a.y >= b.y - slack &&
    a.x + a.width <= b.x + b.width + slack &&
    a.y + a.height <= b.y + b.height + slack
  )
}

function chatCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    return (state.unifiedTabsByWorktree[id] ?? []).filter(
      (tab) => tab.contentType === 'agent-session'
    ).length
  })
}

test('Let it act folds a new room chat over the page, and it unfolds and folds again', async ({
  orcaPage
}) => {
  const { server, base } = await servePage()
  try {
    await waitForSessionReady(orcaPage)
    await dismissSetupScriptPrompts(orcaPage)
    await waitForActiveWorktree(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({
        nativeChatProviders: { claude: true, codex: true },
        defaultTuiAgent: 'claude',
        claudeCodeThemeSyncOffer: 'settled',
        agentCmdOverrides: { claude }
      })
    }, wrapperPath)

    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `${base}/pricing`)
    await expect
      .poll(
        () =>
          orcaPage.evaluate(() =>
            Object.values(window.__store!.getState().browserPagesByWorkspace)
              .flat()
              .some((page) => page.title === 'Acme pricing')
          ),
        T
      )
      .toBe(true)

    // Quick window on the page, then Let it act.
    await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
    await expect(orcaPage.locator('[data-tab-chat-window="page"]')).toBeVisible()
    await orcaPage.locator('[data-tab-chat-let-it-act]').click()
    await expect.poll(() => chatCount(orcaPage), T).toBe(1)

    // The room's chat floats over the page: the real chat view draws inside the window.
    const roomWindow = orcaPage.locator('[data-tab-chat-room-window="agent"]')
    await expect(roomWindow).toBeVisible(T)
    const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
    await expect(chatRoot).toBeVisible(T)
    await expect.poll(() => inside(chatRoot, roomWindow), T).toBe(true)
    await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
    await expect(orcaPage.getByText(/I am looking at a web page/).first()).toBeVisible(T)
    // The page is still on screen, under the window.
    await expect(orcaPage.locator('[data-tab-chat-button]:visible')).toHaveCount(1)
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-room-agent.png') })
    }

    // Quick: quick answers about the page; the chat draws nowhere.
    await orcaPage.locator('[data-tab-chat-mode="quick"]').click()
    await expect(orcaPage.locator('[data-tab-chat-room-window="quick"]')).toBeVisible()
    await expect(orcaPage.locator('[data-tab-chat-input]')).toBeVisible()
    await expect
      .poll(() => inside(chatRoot, orcaPage.locator('[data-tab-chat-room-window="quick"]')))
      .toBe(false)
    await orcaPage.locator('[data-tab-chat-mode="agent"]').click()
    await expect(roomWindow).toBeVisible()

    // Shrink to the pill and back.
    await orcaPage.locator('[data-tab-chat-collapse]').click()
    await expect(orcaPage.locator('[data-tab-chat-room-pill]')).toBeVisible()
    await orcaPage.locator('[data-tab-chat-room-pill]').click()
    await expect(roomWindow).toBeVisible()

    // Unfold: the chat goes back to its pane on the left.
    await orcaPage.locator('[data-tab-chat-unfold]').click()
    await expect(orcaPage.locator('[data-tab-chat-room-window]')).toHaveCount(0)
    await expect(chatRoot).toBeVisible()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-room-unfolded.png') })
    }

    // Fold again from the page's quick window: Agent.
    await orcaPage.locator('[data-tab-chat-button]:visible').last().click()
    await expect(orcaPage.locator('[data-tab-chat-window="page"]')).toBeVisible()
    await orcaPage.locator('[data-tab-chat-window="page"] [data-tab-chat-mode="agent"]').click()
    await expect(roomWindow).toBeVisible(T)
    await expect.poll(() => inside(chatRoot, roomWindow), T).toBe(true)
  } finally {
    server.close()
  }
})
