import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import {
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import {
  claudeTranscriptLines,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'
import { putBeside } from './outside-splits-e2e'

// Forca fork only: helpers shared by the room specs (chat-rooms, shared-tabs). Native chats with a
// saved conversation, test pages from a local server, and what a room's strip shows.

const run = promisify(execFile)

export function servePages(hits: Map<string, number>): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const key = request.url ?? '/'
    hits.set(key, (hits.get(key) ?? 0) + 1)
    const name = `Page ${key.slice(1).toUpperCase()}`
    response.setHeader('content-type', 'text/html')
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

export type Chat = { tabId: string; terminalId: string; key: string }

/** Turns the active terminal into a native chat with a short saved conversation. */
export async function makeChat(page: Page, worktreeId: string, name: string): Promise<Chat> {
  const { paneKey } = await waitForActivePaneHookDescriptor(page)
  const terminalId = paneKey.split(':')[0] ?? ''
  const tabId = await page.evaluate(
    ({ worktreeId, terminalId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.contentType === 'terminal' && tab.entityId === terminalId
        )?.id ?? '',
    { worktreeId, terminalId }
  )
  const sessionId = `e2e-room-${name}`
  const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-room-')), 'chat.jsonl')
  writeFileSync(
    transcriptPath,
    claudeTranscriptLines({
      sessionId,
      userText: `Work on room ${name}.`,
      assistantText: `Room ${name} is ready.`
    })
  )
  await seedClaudeProviderSession(page, { paneKey, worktreeId, sessionId, transcriptPath })
  await toggleTerminalTabToChatView(page, { tabId: terminalId, worktreeId })
  return { tabId, terminalId, key: `tab:${tabId}` }
}

/** The workspace's terminal tabs that are not shown as chats. */
export function plainTerminals(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    (id) =>
      (window.__store?.getState().unifiedTabsByWorktree[id] ?? [])
        .filter((tab) => tab.contentType === 'terminal' && tab.viewMode !== 'chat')
        .map((tab) => tab.id),
    worktreeId
  )
}

/**
 * Makes a chat from a terminal outside the room on screen. A chat is a room at once, and a
 * terminal made while a room is on screen is that room's tab. So a second room that no other chat
 * owns starts from a terminal made before: put beside the room, as "Beside" does, then focused.
 */
export async function makeChatFromOutside(
  page: Page,
  worktreeId: string,
  terminalTabId: string,
  name: string
): Promise<Chat> {
  await putBeside(page, worktreeId, terminalTabId)
  await page.evaluate((id) => window.__store?.getState().activateTab(id), terminalTabId)
  await expect
    .poll(async () => (await waitForActivePaneHookDescriptor(page)).paneKey.split(':')[0])
    .toBe(terminalTabId)
  return makeChat(page, worktreeId, name)
}

export async function openPage(
  electronApp: ElectronApplication,
  worktreeId: string,
  chat: Chat,
  url: string
): Promise<void> {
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
      `id:${worktreeId}`,
      '--json'
    ],
    { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_TAB_ID: chat.tabId } }
  )
}

/**
 * A page the person opens from the chat, as a link clicked in it does: a press inside the chat,
 * then a page with no agent behind it. The chat owns it and stays a plain chat; a page the agent
 * opens (`openPage`) makes its chat a room at once (fleet/plans/agent-driven-tabs.md, design 8).
 */
export async function openPageFromChat(
  electronApp: ElectronApplication,
  page: Page,
  worktreeId: string,
  chat: Chat,
  url: string
): Promise<void> {
  // A chat made a moment ago may not have drawn its buttons yet.
  await expect
    .poll(
      () =>
        page.evaluate((tabId) => {
          const target = document.querySelector(
            `[data-terminal-tab-id="${tabId}"] .native-chat-pane-shell button`
          )
          target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          return target !== null
        }, chat.tabId),
      { message: `No button in chat ${chat.key} to press` }
    )
    .toBe(true)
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
      `id:${worktreeId}`,
      '--json'
    ],
    { env: { ...env, ORCA_USER_DATA_PATH: userDataPath } }
  )
}

/** The webview guests of the test pages: their ids and load times. */
export function guests(electronApp: ElectronApplication): Promise<Record<string, string>> {
  return electronApp.evaluate(async ({ webContents }) => {
    const result: Record<string, string> = {}
    for (const contents of webContents.getAllWebContents()) {
      const url = contents.getURL()
      if (contents.getType() === 'webview' && url.startsWith('http://127.0.0.1')) {
        const origin: number = await contents.executeJavaScript('performance.timeOrigin')
        result[new URL(url).pathname] = `${contents.id}@${origin}`
      }
    }
    return result
  })
}

/** The workspace's two room panes, as the rooms store saved them. */
export async function roomPanes(
  page: Page,
  worktreeId: string
): Promise<{ left: string; right: string }> {
  const read = () =>
    page.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}')?.panes?.[id] ?? null,
      worktreeId
    )
  await expect.poll(read).not.toBeNull()
  return read()
}

/**
 * Whether the chat's right side lists a page: a plain chat's tab strip, or a room's "See all tabs"
 * cards (a room has no tab strip since room-tree step 4). Found by tab id, since an agent-driven
 * page is labelled by its driver ("Agent · working on the page") instead of its title.
 */
export async function expectStripPage(
  page: Page,
  strip: Locator,
  worktreeId: string,
  title: string,
  shown: boolean
): Promise<void> {
  await expect
    .poll(async () => {
      const ids = await page.evaluate(
        ({ worktreeId, title }) => {
          const state = window.__store?.getState()
          const browser = state?.browserTabsByWorktree[worktreeId]?.find(
            (tab) => tab.title === title
          )
          const unified = state?.unifiedTabsByWorktree[worktreeId]?.find(
            (tab) => tab.entityId === browser?.id
          )?.id
          return [browser?.id, unified].filter((id): id is string => Boolean(id))
        },
        { worktreeId, title }
      )
      if (ids.length === 0) {
        return 'hidden'
      }
      const allTabs = page.locator('[data-chat-room-all-tabs-button]:visible')
      if ((await allTabs.count()) === 0) {
        const count = await strip
          .locator(ids.map((id) => `[data-tab-id="${id}"]`).join(', '))
          .count()
        return count > 0 ? 'shown' : 'hidden'
      }
      await allTabs.click()
      await expect(page.locator('[data-chat-room-all-tabs]')).toBeVisible()
      const cards = page.locator(ids.map((id) => `[data-chat-room-card="${id}"]`).join(', '))
      const count = await cards.count()
      await allTabs.click()
      await expect(page.locator('[data-chat-room-all-tabs]')).toHaveCount(0)
      return count > 0 ? 'shown' : 'hidden'
    })
    .toBe(shown ? 'shown' : 'hidden')
}

export function pageTabId(page: Page, worktreeId: string, title: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, title }) => {
      const state = window.__store?.getState()
      const browser = state?.browserTabsByWorktree[worktreeId]?.find((tab) => tab.title === title)
      return (
        state?.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.entityId === browser?.id)?.id ??
        ''
      )
    },
    { worktreeId, title }
  )
}
