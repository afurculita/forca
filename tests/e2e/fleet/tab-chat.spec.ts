import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import {
  waitForActiveTerminalManager,
  waitForTerminalOutput
} from '../terminal/layout/terminal-pane-operations'

// Forca fork only (fleet/plans/tab-chat.md, steps 1 and 2): the floating tab chat answers
// questions about the terminal and the page it floats over. A fake `claude` answers; no model is
// called. The test checks what the prompt held.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-tab-chat-'))
const stubLog = path.join(stubRoot, 'claude-tab-chat.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'tab-chat-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

function prompts(): string[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
}

function servePage(): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(
      '<title>Acme pricing</title><h1>Plans</h1><p>The Team plan costs 8 dollars per seat.</p>'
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

async function ask(page: Page, question: string): Promise<void> {
  const input = page.locator('[data-tab-chat-input]')
  await input.fill(question)
  await input.press('Enter')
}

test('the floating tab chat answers about the terminal and the page under it', async ({
  orcaPage
}) => {
  const { server, base } = await servePage()
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveTerminalManager(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)

    // Terminal: print a marker, then ask about it from the ✦ Ask button.
    const ptyId = await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      const worktreeId = state.activeWorktreeId ?? ''
      const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
        (candidate) => candidate.contentType === 'terminal'
      )
      return tab ? (state.ptyIdsByTabId[tab.id]?.[0] ?? '') : ''
    })
    expect(ptyId).toBeTruthy()
    await orcaPage.evaluate((id) => {
      window.api.pty.write(id, 'echo tabchat-marker-42\r', 'driving')
    }, ptyId)
    // Ask once the terminal shows the marker's output, not just the typed command.
    await waitForTerminalOutput(orcaPage, '\ntabchat-marker-42', 15_000)

    await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
    const window_ = orcaPage.locator('[data-tab-chat-window="terminal"]')
    await expect(window_).toBeVisible()
    await ask(orcaPage, 'What did I just run?')
    await expect(window_.locator('[data-tab-chat-turn="assistant"]')).toContainText(
      'I can see: tabchat-marker-42',
      { timeout: 30_000 }
    )
    const terminalPrompt = prompts().at(-1) ?? ''
    expect(terminalPrompt).toContain('The person is looking at a terminal.')
    expect(terminalPrompt).toContain('Question: What did I just run?')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-terminal.png') })
    }

    // Esc closes; ⌥Space opens it again over the terminal.
    await orcaPage.locator('[data-tab-chat-input]').press('Escape')
    await expect(window_).toHaveCount(0)
    await orcaPage.locator('.xterm-helper-textarea:visible').first().focus()
    await orcaPage.keyboard.press('Alt+Space')
    await expect(window_).toBeVisible()
    // The thread is kept per tab.
    await expect(window_.locator('[data-tab-chat-turn="user"]')).toHaveText('What did I just run?')

    // Page: the window follows the pane's active tab and reads the page text.
    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `${base}/pricing`)
    // Ask once the page has loaded: its title is in the store.
    await expect
      .poll(
        () =>
          orcaPage.evaluate(() =>
            Object.values(window.__store!.getState().browserPagesByWorkspace)
              .flat()
              .some((page) => page.title === 'Acme pricing')
          ),
        { timeout: 20_000, message: 'the pricing page did not load' }
      )
      .toBe(true)
    // The chat belongs to the terminal tab it was opened on: a new tab in the pane hides it.
    await expect(orcaPage.locator('[data-tab-chat-window]')).toHaveCount(0)
    await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
    const pageWindow = orcaPage.locator('[data-tab-chat-window="page"]')
    await expect(pageWindow).toBeVisible({ timeout: 15_000 })
    await expect(pageWindow.locator('[data-tab-chat-chip="on"]')).toContainText('127.0.0.1', {
      timeout: 15_000
    })
    await ask(orcaPage, 'How much is Team?')
    await expect(pageWindow.locator('[data-tab-chat-turn="assistant"]')).toContainText(
      'Team plan costs 8 dollars',
      { timeout: 30_000 }
    )
    // The page rode on the first question as its attachment; the box no longer shows it.
    await expect(pageWindow.locator('[data-tab-chat-attachments="0"]')).toContainText('127.0.0.1')
    await expect(pageWindow.locator('[data-hud-part="composer"] [data-tab-chat-chip]')).toHaveCount(
      0
    )
    const pagePrompt = prompts().at(-1) ?? ''
    expect(pagePrompt).toContain('The person is looking at a web page.')
    expect(pagePrompt).toContain('Title: Acme pricing')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-page.png') })
    }

    // × on the chip asks without the tab.
    await pageWindow.locator('[data-tab-chat-chip="on"]').first().click()
    await expect(pageWindow.locator('[data-tab-chat-chip="off"]')).toBeVisible()
    await ask(orcaPage, 'And without the page?')
    await expect(pageWindow.locator('[data-tab-chat-turn="assistant"]').last()).toContainText(
      'I can see: nothing',
      { timeout: 30_000 }
    )
    expect(prompts().at(-1)).not.toContain('looking at')

    // Another tab in the pane hides the page's chat; coming back shows it, thread kept.
    const tabIds = await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      const tabs = state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []
      return {
        terminal: tabs.find((tab) => tab.contentType === 'terminal')?.id ?? '',
        page: tabs.find((tab) => tab.contentType === 'browser')?.id ?? ''
      }
    })
    await orcaPage.evaluate((id) => window.__store!.getState().activateTab(id), tabIds.terminal)
    await expect(orcaPage.locator('[data-tab-chat-window]')).toHaveCount(0)
    await orcaPage.evaluate((id) => window.__store!.getState().activateTab(id), tabIds.page)
    await expect(pageWindow).toBeVisible()
    await expect(pageWindow.locator('[data-tab-chat-turn="user"]').first()).toHaveText(
      'How much is Team?'
    )

    // The model pill picks the quick model; the choice shows on the pill.
    await pageWindow.locator('[data-tab-chat-model]').click()
    await orcaPage.getByRole('menuitemradio', { name: /Sonnet/ }).click()
    await expect(pageWindow.locator('[data-tab-chat-model]')).toContainText('Sonnet')

    // Dark theme: the same window turns to midnight glass.
    await orcaPage.evaluate(() => document.documentElement.classList.add('dark'))
    if (SCREENSHOTS) {
      // Let the buttons' colour fades finish before the picture.
      await orcaPage.waitForTimeout(400)
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-page-dark.png') })
    }
    await orcaPage.evaluate(() => document.documentElement.classList.remove('dark'))

    // Dock: the window becomes a full-height sheet on the pane's right edge, and floats back.
    const floatBox = await pageWindow.boundingBox()
    await pageWindow.locator('[data-tab-chat-dock]').click()
    await expect(pageWindow).toHaveAttribute('data-hud-layout', 'sheet')
    await expect
      .poll(async () => (await pageWindow.boundingBox())?.height ?? 0)
      .toBeGreaterThan(floatBox?.height ?? 0)
    // The sheet starts below the address bar, so ✦ Ask stays in view.
    const askBox = await orcaPage.locator('[data-tab-chat-button]').first().boundingBox()
    const sheetBox = await pageWindow.boundingBox()
    expect(sheetBox?.y ?? 0).toBeGreaterThanOrEqual((askBox?.y ?? 0) + (askBox?.height ?? 0))
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-sheet.png') })
    }
    await pageWindow.locator('[data-tab-chat-dock]').click()
    await expect(pageWindow).toHaveAttribute('data-hud-layout', 'float')
  } finally {
    server.close()
  }
})
