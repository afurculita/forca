import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/tab-chat.md, step 3; rooms-simplify.md step 6b, journey 8): "Let it
// act" turns a page into a room whose parent is the page: the page sits on the left, the room's
// chat floats over it and stays floating; the window switches to quick answers and shrinks to a
// pill. Two page rooms share the root pane; switching rooms and back keeps each page left. A fake
// `claude` plays the agent; no model is called.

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
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(
      request.url === '/docs'
        ? '<title>Acme docs</title><h1>Docs</h1><p>Read me.</p>'
        : '<title>Acme pricing</title><h1>Plans</h1><p>Team costs 8 dollars.</p>'
    )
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

type RootLayout = {
  /** The pane the page sits in, and whether that is the room's root pane (not its right pane). */
  pane: string
  rootPane: boolean
  /** The page is the tab that pane shows. */
  shown: boolean
}

/** Where a room's parent page sits, read from the saved rooms and the app's panes. */
function rootLayout(page: Page, title: string): Promise<RootLayout | null> {
  return page.evaluate((title) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const browser = state.browserTabsByWorktree[id]?.find((tab) => tab.title === title)
    const tab = state.unifiedTabsByWorktree[id]?.find((entry) => entry.entityId === browser?.id)
    const saved = JSON.parse(localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}')
    const panes: { left: string; right: string } | undefined = saved.panes?.[id]
    const rooted = Object.values<{ rootTabId?: string }>(saved.rooms ?? {}).some(
      (room) => room.rootTabId === tab?.id
    )
    if (!tab || !panes || !rooted) {
      return null
    }
    const group = state.groupsByWorktree[id]?.find((entry) => entry.id === tab.groupId)
    return {
      pane: tab.groupId,
      rootPane: tab.groupId !== panes.left && tab.groupId !== panes.right,
      shown: group?.activeTabId === tab.id
    }
  }, title)
}

/** The page's pane (its tab row or head) is drawn leftmost, the room's chat pane is not, and the window floats over it. */
async function expectPageLeft(page: Page, pane: string): Promise<void> {
  const head = page.locator(`[data-tab-group-strip-id="${pane}"]`)
  await expect(head).toBeVisible(T)
  await expect
    .poll(async () => {
      const box = await head.boundingBox()
      const others = await page
        .locator('[data-tab-group-strip-id]:visible')
        .evaluateAll((heads) => heads.map((entry) => entry.getBoundingClientRect().left))
      return box ? others.every((left) => left >= box.x - 2) : false
    }, T)
    .toBe(true)
  const windowBox = await page.locator('[data-tab-chat-room-window="agent"]').boundingBox()
  const headBox = await head.boundingBox()
  expect(
    windowBox && headBox
      ? windowBox.x >= headBox.x - 4 &&
          windowBox.x + windowBox.width <= headBox.x + headBox.width + 4
      : false
  ).toBe(true)
}

async function letItActOnShownPage(page: Page): Promise<void> {
  await page.locator('[data-tab-chat-button]:visible').first().click()
  await expect(page.locator('[data-tab-chat-window="page"]')).toBeVisible()
  await page.locator('[data-tab-chat-let-it-act]').click()
}

function pageTab(page: Page, title: string): Promise<string> {
  return page.evaluate((title) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const browser = state.browserTabsByWorktree[id]?.find((tab) => tab.title === title)
    return state.unifiedTabsByWorktree[id]?.find((tab) => tab.entityId === browser?.id)?.id ?? ''
  }, title)
}

/** The room's top row in the sidebar: its parent page. */
async function clickRootRow(page: Page, title: string): Promise<void> {
  const tabId = await pageTab(page, title)
  await page.locator(`[data-chat-room-root="${tabId}"]:visible [data-chat-room-tree-row]`).click()
}

test('Let it act makes a page room: the page left, its chat floating over it, kept on switching', async ({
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
    await turnSpacesOn(orcaPage)

    // Two pages in Tabs: the docs first, then the pricing page on screen.
    for (const url of [`${base}/docs`, `${base}/pricing`]) {
      await orcaPage.evaluate((url) => {
        const state = window.__store!.getState()
        state.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })
      }, url)
    }
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            () =>
              Object.values(window.__store!.getState().browserPagesByWorkspace)
                .flat()
                .filter((page) => page.title === 'Acme pricing' || page.title === 'Acme docs')
                .length
          ),
        T
      )
      .toBe(2)

    // Let it act on the pricing page.
    await letItActOnShownPage(orcaPage)
    await expect.poll(() => chatCount(orcaPage), T).toBe(1)

    // The room's chat floats over the page: the real chat view draws inside the window.
    const roomWindow = orcaPage.locator('[data-tab-chat-room-window="agent"]')
    await expect(roomWindow).toBeVisible(T)
    const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
    await expect(chatRoot).toBeVisible(T)
    await expect.poll(() => inside(chatRoot, roomWindow), T).toBe(true)
    await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
    await expect(orcaPage.getByText(/I am looking at a web page/).first()).toBeVisible(T)
    // The page is the room's parent, in its own pane on the left; the chat stays floating.
    await expect
      .poll(() => rootLayout(orcaPage, 'Acme pricing'), T)
      .toMatchObject({ rootPane: true, shown: true })
    const pricing = (await rootLayout(orcaPage, 'Acme pricing'))!
    await expectPageLeft(orcaPage, pricing.pane)
    await expect(orcaPage.locator('[data-tab-chat-unfold]')).toHaveCount(0)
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

    // A second page room, from the docs page in Tabs: it shares the root pane.
    const docs = await pageTab(orcaPage, 'Acme docs')
    await orcaPage.locator(`[data-forca-workspace-open-tab="${docs}"]:visible`).click()
    await expect.poll(() => orcaPage.locator('[data-tab-chat-room-window]').count(), T).toBe(0)
    await letItActOnShownPage(orcaPage)
    await expect.poll(() => chatCount(orcaPage), T).toBe(2)
    await expect
      .poll(() => rootLayout(orcaPage, 'Acme docs'), T)
      .toMatchObject({ rootPane: true, shown: true, pane: pricing.pane })
    await expect(roomWindow).toBeVisible(T)
    await expectPageLeft(orcaPage, pricing.pane)

    // Switch rooms and back, by the rooms' top rows: each page comes back on the left.
    for (const [title, other] of [
      ['Acme pricing', 'Acme docs'],
      ['Acme docs', 'Acme pricing'],
      ['Acme pricing', 'Acme docs']
    ] as const) {
      await clickRootRow(orcaPage, title)
      await expect.poll(() => rootLayout(orcaPage, title), T).toMatchObject({ shown: true })
      await expect.poll(() => rootLayout(orcaPage, other), T).toMatchObject({ shown: false })
      await expect(roomWindow).toBeVisible(T)
      await expectPageLeft(orcaPage, pricing.pane)
      await expect(orcaPage.locator('[data-tab-chat-unfold]')).toHaveCount(0)
    }
  } finally {
    server.close()
  }
})
