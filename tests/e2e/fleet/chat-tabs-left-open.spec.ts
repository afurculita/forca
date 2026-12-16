import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md, "Chat tabs"): what a chat opens sits under its
// row, a page opened by that page joins the chat too, a row's menu moves a tab out of the chat, tabs nobody looked at for hours list under "Left open", a file the chat
// opens with `orca file open` lists under it, and closing a chat offers to close its tabs.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-chat-tabs-left-open-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

test('chat tabs: tree, move out, left open and the close offer', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>Page ${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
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

    // A plain native chat.
    await orcaPage
      .getByRole('button', { name: 'New tab', exact: true })
      .last()
      .click({ force: true })
    await orcaPage
      .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
      .first()
      .click({ force: true })
    const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
    await expect(chatBox).toBeVisible(T)
    await orcaPage.locator('[data-chat-room-start]').click()
    await orcaPage
      .locator('[data-chat-room-start-menu]')
      .getByRole('menuitemradio', { name: /Chat/ })
      .click()
    await chatBox.click({ force: true })
    await orcaPage.keyboard.type('plain chat')
    await orcaPage.keyboard.press('Enter')
    await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
    const chat = await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      const worktreeId = state.activeWorktreeId ?? ''
      const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
        (entry) => entry.contentType === 'agent-session'
      )
      return { worktreeId, tabId: tab?.id ?? '', sessionId: tab?.entityId ?? '' }
    })
    expect(chat.sessionId).not.toBe('')

    // The chat opens a page, as `orca tab create` from inside it does.
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
    )
    const openFromChat = (pathname: string) =>
      run(
        process.execPath,
        [
          path.join(process.cwd(), 'out', 'cli', 'index.js'),
          'tab',
          'create',
          '--url',
          `${base}${pathname}`,
          '--worktree',
          `id:${chat.worktreeId}`,
          '--json'
        ],
        {
          env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_AGENT_SESSION_ID: chat.sessionId }
        }
      )
    await openFromChat('/first')
    const tree = orcaPage.locator(
      `[data-forca-space-chats] [data-chat-room-tree="session:${chat.sessionId}"]`
    )
    await expect(tree.locator('[data-chat-room-tree-row]')).toHaveCount(1, T)

    // That page opens another page (target=_blank): it joins the same chat.
    await expect
      .poll(
        () =>
          electronApp.evaluate(({ webContents }) =>
            webContents
              .getAllWebContents()
              .some((wc) => wc.getURL().endsWith('/first') && !wc.isLoading())
          ),
        T
      )
      .toBe(true)
    await electronApp.evaluate(async ({ webContents }, url) => {
      const guest = webContents.getAllWebContents().find((wc) => wc.getURL().endsWith('/first'))
      await guest?.executeJavaScript(`window.open(${JSON.stringify(url)}, '_blank')`, true)
    }, `${base}/second`)
    await expect(tree.locator('[data-chat-room-tree-row]')).toHaveCount(2, T)
    const tabIdOf = (pathname: string) =>
      orcaPage.evaluate(
        ({ worktreeId, pathname }) => {
          const state = window.__store!.getState()
          const page = (state.browserTabsByWorktree[worktreeId] ?? []).find((entry) =>
            entry.url.endsWith(pathname)
          )
          return (
            (state.unifiedTabsByWorktree[worktreeId] ?? []).find((tab) => tab.entityId === page?.id)
              ?.id ?? ''
          )
        },
        { worktreeId: chat.worktreeId, pathname }
      )
    const first = await tabIdOf('/first')
    const second = await tabIdOf('/second')
    expect(second).not.toBe('')

    // Move out of the chat: it leaves the tree and lists under Tabs.
    await tree.locator(`[data-chat-room-tree-row="${second}"]`).click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Move out of the chat' }).click()
    await expect(tree.locator('[data-chat-room-tree-row]')).toHaveCount(1, T)
    await expect(orcaPage.locator(`[data-forca-workspace-open-tab="${second}"]`)).toBeVisible(T)

    // The other one too: the chat has no tabs left, so its tree goes.
    await tree.locator(`[data-chat-room-tree-row="${first}"]`).click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Move out of the chat' }).click()
    await expect(tree).toHaveCount(0, T)
    await expect(orcaPage.locator(`[data-forca-workspace-open-tab="${first}"]`)).toBeVisible(T)

    // Nobody looked at the moved-out page for 5 hours: "1 left open" in the Tabs header.
    await orcaPage.evaluate(
      ({ worktreeId, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId }),
      chat
    )
    await orcaPage.evaluate(
      ({ worktreeId, tabId }) => {
        const old = Date.now() - 5.5 * 3_600_000
        window.__store!.setState((state) => ({
          unifiedTabsByWorktree: {
            ...state.unifiedTabsByWorktree,
            [worktreeId]: (state.unifiedTabsByWorktree[worktreeId] ?? []).map((tab) =>
              tab.id === tabId ? { ...tab, createdAt: old, lastFocusedAt: old } : tab
            )
          }
        }))
      },
      { worktreeId: chat.worktreeId, tabId: second }
    )
    await expect(
      orcaPage.locator(`[data-forca-workspace-open-tab="${second}"] [data-forca-left-open-mark]`)
    ).toHaveText('5h', T)
    // It is still on screen in the right-hand pane; from the space's other workspace it is not.
    await orcaPage
      .locator('[data-forca-space-folders] [data-forca-space-workspace]')
      .filter({ hasText: 'e2e-secondary' })
      .click()
    const leftOpen = orcaPage.locator('[data-forca-left-open]')
    await expect(leftOpen).toHaveText(/1 left open/, T)
    await leftOpen.click()
    await expect(orcaPage.locator(`[data-forca-left-open-row="${second}"]`)).toContainText('5h')
    if (SCREENSHOTS) {
      await orcaPage
        .locator('[data-forca-left-open-list]')
        .screenshot({ path: path.join(SCREENSHOTS, 'left-open-list.png') })
      await orcaPage
        .locator('[data-forca-space-overview]')
        .screenshot({ path: path.join(SCREENSHOTS, 'left-open-sidebar.png') })
    }
    await orcaPage.locator('[data-forca-left-open-close-all]').click()
    await expect(leftOpen).toHaveCount(0, T)
    await expect.poll(() => tabIdOf('/second')).toBe('')
    await orcaPage.locator(`[data-forca-space-workspace="${chat.worktreeId}"]`).first().click()
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId))
      .toBe(chat.worktreeId)

    // A file the chat opens (`orca file open`) lists under it too.
    await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'file',
        'open',
        '--path',
        'src/index.ts',
        '--worktree',
        `id:${chat.worktreeId}`,
        '--json'
      ],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_AGENT_SESSION_ID: chat.sessionId } }
    )
    await expect(tree.locator('[data-chat-room-tree-row]')).toHaveCount(1, T)
    await expect(tree).toContainText('index.ts')
    // With the file's type icon, as the file explorer draws it.
    await expect(tree.locator('[data-chat-room-tree-row] [data-forca-file-icon]')).toBeVisible(T)
    const fileTab = await orcaPage.evaluate(
      (worktreeId) =>
        (window.__store!.getState().unifiedTabsByWorktree[worktreeId] ?? []).find((tab) =>
          decodeURIComponent(tab.entityId).endsWith('/src/index.ts')
        )?.id ?? '',
      chat.worktreeId
    )
    await orcaPage.evaluate((tabId) => window.__store!.getState().closeUnifiedTab(tabId), fileTab)
    await expect(tree).toHaveCount(0, T)

    // Closing the chat while a page it opened is open offers to close that page too.
    await openFromChat('/third')
    await expect(tree.locator('[data-chat-room-tree-row]')).toHaveCount(1, T)
    await orcaPage.evaluate(
      (tabId) => window.__store!.getState().closeUnifiedTab(tabId),
      chat.tabId
    )
    await orcaPage.getByRole('button', { name: 'Close it' }).click(T)
    await expect.poll(() => tabIdOf('/third')).toBe('')
  } finally {
    server.close()
  }
})
