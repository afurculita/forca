import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only (fleet/plans/spaces-rooms.md, step 2): the tabs a chat opened show as chips at
// the end of the chat. A closed tab's chip turns dashed, and clicking it opens the tab again.

const STORAGE_KEY = 'forca.chatRooms.tabOwners.v1'
const run = promisify(execFile)

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    const name = request.url?.includes('two') ? 'Page two' : 'Page one'
    response.end(`<title>${name}</title><h1>${name}</h1>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

function tabGroupId(page: Page, worktreeId: string, tabId: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store?.getState().unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)
        ?.groupId ?? '',
    { worktreeId, tabId }
  )
}

function ownedTabIds(page: Page, worktreeId: string, chat: string): Promise<string[]> {
  return page.evaluate(
    ({ key, worktreeId, chat }) => {
      const saved: Record<string, { links: Record<string, { chat: string }> } | undefined> =
        JSON.parse(localStorage.getItem(key) ?? '{}')
      return Object.entries(saved[worktreeId]?.links ?? {})
        .filter(([, link]) => link.chat === chat)
        .map(([tabId]) => tabId)
    },
    { key: STORAGE_KEY, worktreeId, chat }
  )
}

test('a chat lists its tabs as chips, and a closed chip opens its tab again', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    const terminalId = paneKey.split(':')[0] ?? ''
    const chatTabId = await orcaPage.evaluate(
      ({ worktreeId, terminalId }) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[worktreeId]?.find(
            (tab) => tab.contentType === 'terminal' && tab.entityId === terminalId
          )?.id ?? '',
      { worktreeId, terminalId }
    )
    expect(chatTabId).toBeTruthy()

    // A chat drawn over the terminal, with a short saved conversation.
    const sessionId = 'e2e-chips-session'
    const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-chips-')), 'chat.jsonl')
    writeFileSync(
      transcriptPath,
      claudeTranscriptLines({
        sessionId,
        userText: 'Look up the two pages for me.',
        assistantText: 'I opened both pages beside this chat.'
      })
    )
    await enableNativeChatSetting(orcaPage)
    await seedClaudeProviderSession(orcaPage, { paneKey, worktreeId, sessionId, transcriptPath })
    await toggleTerminalTabToChatView(orcaPage, { tabId: terminalId, worktreeId })
    await expect(orcaPage.getByText('I opened both pages beside this chat.')).toBeVisible()

    // The agent in that terminal opens two pages with the CLI.
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
    )
    for (const url of [`${base}/one`, `${base}/two`]) {
      await run(
        process.execPath,
        [
          path.join(process.cwd(), 'out', 'cli', 'index.js'),
          'tab',
          'create',
          '--url',
          url,
          '--worktree',
          `id:${worktreeId}`,
          '--json'
        ],
        { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_TAB_ID: chatTabId } }
      )
    }
    const chat = `tab:${chatTabId}`
    await expect.poll(() => ownedTabIds(orcaPage, worktreeId, chat)).toHaveLength(2)
    const [firstId, secondId] = await ownedTabIds(orcaPage, worktreeId, chat)
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chatTabId)

    const list = orcaPage.locator('[data-fleet-chat-tab-chips]')
    const chips = list.locator('[data-chat-tab-chip]')
    await expect(list).toBeVisible()
    await expect(chips).toHaveCount(2)
    await expect(list).toContainText('2 tabs · 2 open')
    await list.scrollIntoViewIfNeeded()
    await orcaPage.screenshot({ path: '/tmp/forca-step2-chips.png' })

    // "Show beside the chat" moves a page out of the chat's pane through main, which owns the
    // layout. A move made only in this window is drawn over by main's next frame, so it must stay.
    const chatGroupId = await tabGroupId(orcaPage, worktreeId, chatTabId)
    const secondChip = list.locator(`[data-chat-tab-chip="${secondId}"]`)
    expect(await tabGroupId(orcaPage, worktreeId, secondId ?? '')).toBe(chatGroupId)
    await secondChip.getByRole('button').first().click()
    await expect.poll(() => tabGroupId(orcaPage, worktreeId, secondId ?? '')).not.toBe(chatGroupId)
    expect(await tabGroupId(orcaPage, worktreeId, secondId ?? '')).not.toBe('')

    // Close the first page with its chip's ×: the one-line list hides it behind "+1 more".
    const first = list.locator(`[data-chat-tab-chip="${firstId}"]`)
    await first.getByRole('button', { name: /^Close / }).click()
    await expect(list).toContainText('2 tabs · 1 open')
    await expect(list.getByRole('button', { name: '+1 more' })).toBeVisible()

    // The count shows every chip; the closed one is dashed, in its old place.
    await list.getByRole('button', { name: /2 tabs · 1 open/ }).click()
    await expect(chips).toHaveCount(2)
    await expect(chips.first()).toHaveAttribute('data-chip-state', 'closed')
    await expect(chips.first()).toHaveClass(/border-dashed/)
    await orcaPage.screenshot({ path: '/tmp/forca-step2-chips-expanded.png' })

    // Clicking it opens the page again, owned by the same chat, and the chip is solid.
    await chips.first().getByRole('button').first().click()
    await expect(list).toContainText('2 tabs · 2 open')
    await expect(chips.first()).toHaveAttribute('data-chip-state', 'open')
    await expect.poll(() => ownedTabIds(orcaPage, worktreeId, chat)).toHaveLength(2)
    const reopenedUrl = await orcaPage.evaluate(
      ({ worktreeId, tabId }) => {
        const state = window.__store?.getState()
        const tab = state?.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === tabId)
        return state?.browserTabsByWorktree[worktreeId]?.find((page) => page.id === tab?.entityId)
          ?.url
      },
      { worktreeId, tabId: (await chips.first().getAttribute('data-chat-tab-chip')) ?? '' }
    )
    expect(reopenedUrl).toBe(`${base}/one`)

    // Main has drawn the close and the reopen since; a page moved only in this window would be back
    // in the chat's pane by now. It stays beside the chat.
    expect(await tabGroupId(orcaPage, worktreeId, secondId ?? '')).not.toBe(chatGroupId)
    expect(await tabGroupId(orcaPage, worktreeId, chatTabId)).toBe(chatGroupId)
  } finally {
    server.close()
  }
})
