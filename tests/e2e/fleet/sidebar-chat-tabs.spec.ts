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

// Forca fork only: in one-space-at-a-time mode, the chat you are in shows as active in the Chats
// list, and a page a plain chat (not a room) opened shows under that chat's row.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-sidebar-chat-tabs-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

test('the open chat is active in the sidebar, and a page a plain chat opened sits under it', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Chat page</title><h1>Chat page</h1>')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const url = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/page`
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

    // A native chat, picked as a plain chat before its first message.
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
    // New chats start as rooms; this one is picked as a plain chat.
    await orcaPage.locator('[data-chat-room-start]').click()
    await orcaPage
      .locator('[data-chat-room-start-menu]')
      .getByRole('menuitemradio', { name: /Chat/ })
      .click()
    await expect(orcaPage.locator('[data-chat-room-start]')).toHaveAttribute(
      'data-chat-room-start',
      'chat'
    )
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

    // The chat is the one you are in: its row in the Chats list is active.
    const row = orcaPage.locator('[data-forca-space-chats] [data-forca-space-chat]')
    await expect(row.locator('[data-focused-agent-pane="true"]')).toHaveCount(1, T)

    // The chat opens a page (as `orca tab create` from inside it does).
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
    )
    await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'tab',
        'create',
        '--url',
        url,
        '--worktree',
        `id:${chat.worktreeId}`,
        '--json'
      ],
      {
        env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_AGENT_SESSION_ID: chat.sessionId }
      }
    )

    // The page shows under the chat's row, though the chat is not a room.
    const tree = orcaPage.locator(
      `[data-forca-space-chats] [data-chat-room-tree="session:${chat.sessionId}"]`
    )
    await expect(tree).toBeVisible(T)
    await expect(tree).toContainText('1 tab')
    const pageRow = tree.locator('[data-chat-room-tree-row]')
    await expect(pageRow).toHaveCount(1, T)
    await orcaPage.screenshot({ path: '/tmp/forca-sidebar-chat-tabs.png' })

    // A click shows the page; going back to the chat makes its row active again.
    await pageRow.click()
    await expect(pageRow).toHaveAttribute('aria-current', 'true', T)
    await orcaPage.evaluate(
      ({ worktreeId, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId }),
      chat
    )
    await expect(row.locator('[data-focused-agent-pane="true"]')).toHaveCount(1, T)
  } finally {
    server.close()
  }
})
