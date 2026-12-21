import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'
import { showActivePaneAsNativeChat } from '../agents/session-fixtures/native-chat-view'
import { openPageFromChat } from './chat-room-e2e-setup'
import { putBeside } from './outside-splits-e2e'

// Forca fork only (fleet/plans/spaces-rooms.md, step 4): a room is the only mode for a chat. A new
// chat starts as one, and an older chat becomes one when it comes on screen.

const ROOMS_KEY = 'forca.chatRooms.rooms.v1'
/** Where an old saved Chat/Room default lived; nothing reads it now. */
const DEFAULT_KEY = 'forca.chatRooms.runDefault.v1'
const run = promisify(execFile)

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const name = `Page ${(request.url ?? '/').slice(1).toUpperCase()}`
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

/** The active terminal's tab and its chat key. */
async function activeTerminal(
  page: Page
): Promise<{ tabId: string; terminalId: string; paneKey: string; worktreeId: string }> {
  const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(page)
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
  return { tabId, terminalId, paneKey, worktreeId }
}

function isRoom(page: Page, chat: string): Promise<boolean> {
  return page.evaluate(
    ({ key, chat }) => {
      const saved: { rooms?: Record<string, { on?: boolean } | undefined> } = JSON.parse(
        localStorage.getItem(key) ?? '{}'
      )
      return saved.rooms?.[chat]?.on === true
    },
    { key: ROOMS_KEY, chat }
  )
}

/** How many tab groups (panes) a workspace has. */
function groupCount(page: Page, worktreeId: string): Promise<number> {
  return page.evaluate(
    (id) => window.__store?.getState().groupsByWorktree[id]?.length ?? 0,
    worktreeId
  )
}

/** The titles in a room's right strip, in strip order. */
function rightStripTitles(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    ({ key, worktreeId }) => {
      const saved: { panes?: Record<string, { right?: string } | undefined> } = JSON.parse(
        localStorage.getItem(key) ?? '{}'
      )
      const right = saved.panes?.[worktreeId]?.right
      const state = window.__store?.getState()
      const group = state?.groupsByWorktree[worktreeId]?.find((entry) => entry.id === right)
      const tabs = state?.unifiedTabsByWorktree[worktreeId] ?? []
      return (group?.tabOrder ?? []).map((id) => tabs.find((tab) => tab.id === id)?.label ?? '')
    },
    { key: ROOMS_KEY, worktreeId }
  )
}

/** The room's two panes, once saved. */
async function roomPanes(page: Page, worktreeId: string): Promise<{ left: string; right: string }> {
  let panes = { left: '', right: '' }
  await expect
    .poll(async () => {
      panes = await page.evaluate(
        ({ key, worktreeId }) => {
          const saved: { panes?: Record<string, { left: string; right: string } | undefined> } =
            JSON.parse(localStorage.getItem(key) ?? '{}')
          return saved.panes?.[worktreeId] ?? { left: '', right: '' }
        },
        { key: ROOMS_KEY, worktreeId }
      )
      return panes.right
    })
    .not.toBe('')
  return panes
}

/** The drawn width of a pane's body; 0 when the pane is not drawn. */
function bodyWidth(page: Page, groupId: string): Promise<number> {
  return page.evaluate(
    (id) =>
      document.querySelector(`[data-tab-group-body-id="${id}"]`)?.getBoundingClientRect().width ??
      0,
    groupId
  )
}

function surfaceWidth(page: Page, worktreeId: string): Promise<number> {
  return page.evaluate(
    (id) =>
      document.querySelector(`[data-workspace-surface-id="${id}"]`)?.getBoundingClientRect()
        .width ?? 0,
    worktreeId
  )
}

async function openPage(
  electronApp: ElectronApplication,
  worktreeId: string,
  chatTabId: string,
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
    { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_TAB_ID: chatTabId } }
  )
}

test('a new chat is a room, with no Chat or Room choice, before and after its first message', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  // A terminal made now (after the first one is up), shown as a chat with no message yet.
  await waitForActivePaneHookDescriptor(orcaPage)
  await createTerminalTabFromMenu(orcaPage)
  await enableNativeChatSetting(orcaPage)
  // An old saved "Chat" default from before a room was the only mode no longer counts.
  await orcaPage.evaluate(
    (key) => localStorage.setItem(key, JSON.stringify({ mode: 'chat', picked: true })),
    DEFAULT_KEY
  )
  // Read before it shows as a chat: the room it becomes moves focus as it lays out.
  const { tabId, paneKey, worktreeId } = await activeTerminal(orcaPage)
  const chat = `tab:${tabId}`
  await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
  // A room with nothing open shows its right side, saying so, instead of folding it away.
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(1)
  await expect(orcaPage.locator('[data-chat-room-folded]')).toHaveCount(0)
  // ⌘\ hides the view: the "Nothing open yet" side goes too, instead of landing over the chat.
  await orcaPage
    .locator('[data-native-chat-root="true"]')
    .last()
    .getByRole('textbox')
    .click({ force: true })
  await orcaPage.keyboard.press('Meta+Backslash')
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(0)
  await orcaPage.keyboard.press('Meta+Backslash')
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(1)
  // The room header's one hide button does the same in an empty room (rooms-simplify.md step 1).
  await orcaPage.locator('[data-room-tabs-toggle]').click()
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(0)
  await orcaPage.locator('[data-room-tabs-toggle]').click()
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(1)
  // The first terminal shares the chat's pane, so the room took a pane of its own beside it.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(3)
  // No switch in the prompt box: a chat is always a room.
  await expect(orcaPage.locator('[data-chat-room-start]')).toHaveCount(0)

  const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-start-')), 'chat.jsonl')
  writeFileSync(
    transcriptPath,
    claudeTranscriptLines({
      sessionId: 'e2e-start-session',
      userText: 'Start working.',
      assistantText: 'Working on it in this room.'
    })
  )
  await seedClaudeProviderSession(orcaPage, {
    paneKey,
    worktreeId,
    sessionId: 'e2e-start-session',
    transcriptPath
  })
  await expect(orcaPage.getByText('Working on it in this room.')).toBeVisible()
  expect(await isRoom(orcaPage, chat)).toBe(true)
  // The room's ⋯ menu has no "Make it a chat".
  await orcaPage.locator(`[data-chat-room-menu="${chat}"]`).click()
  await expect(orcaPage.getByRole('menuitem', { name: 'Make it a chat' })).toHaveCount(0)
  await orcaPage.keyboard.press('Escape')
  await orcaPage.screenshot({ path: '/tmp/forca-room-only-new.png' })
})

test('a chat that already has messages becomes a room on screen, and its pages open beside it', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const { tabId, terminalId, paneKey, worktreeId } = await activeTerminal(orcaPage)
    const chat = `tab:${tabId}`
    const asChat = { tabId, terminalId, key: chat }
    const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-old-')), 'chat.jsonl')
    writeFileSync(
      transcriptPath,
      claudeTranscriptLines({
        sessionId: 'e2e-old-session',
        userText: 'Look these up.',
        assistantText: 'I opened three pages.'
      })
    )
    await enableNativeChatSetting(orcaPage)
    await seedClaudeProviderSession(orcaPage, {
      paneKey,
      worktreeId,
      sessionId: 'e2e-old-session',
      transcriptPath
    })
    await toggleTerminalTabToChatView(orcaPage, { tabId: terminalId, worktreeId })
    await expect(orcaPage.getByText('I opened three pages.')).toBeVisible()
    // A chat with messages is a room too, once it is on screen.
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)

    for (const name of ['one', 'two', 'three']) {
      await openPageFromChat(electronApp, orcaPage, worktreeId, asChat, `${base}/${name}`)
    }
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    // Its pages sit on the right, in the order they were opened; nothing hides behind the chat.
    await expect
      .poll(() => rightStripTitles(orcaPage, worktreeId))
      .toEqual(['Page ONE', 'Page TWO', 'Page THREE'])
    // No chips at the chat's end and no offer to make it a room.
    await expect(orcaPage.locator('[data-fleet-chat-tab-chips]')).toHaveCount(0)
    await expect(orcaPage.locator('[data-chat-room-offer]')).toHaveCount(0)

    // A chat left as a plain chat by an older Forca turns back into a room while on screen.
    await orcaPage.evaluate((key) => window.__forcaChatRooms?.setChatRoomMode(key, false), chat)
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
    await expect
      .poll(() => rightStripTitles(orcaPage, worktreeId))
      .toEqual(['Page ONE', 'Page TWO', 'Page THREE'])
    await orcaPage.screenshot({ path: '/tmp/forca-room-only-old.png' })
  } finally {
    server.close()
  }
})

test('a new room with nothing open shows its empty right side, and its first page fills it', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const first = await waitForActivePaneHookDescriptor(orcaPage)
    await createTerminalTabFromMenu(orcaPage)
    // The chat-to-be is alone in its pane, so the room keeps that pane (a terminal beside it
    // would keep the pane and give the room its own).
    await orcaPage.evaluate(({ worktreeId, paneKey }) => {
      const state = window.__store?.getState()
      const terminalId = paneKey.split(':')[0]
      const tab = state?.unifiedTabsByWorktree[worktreeId]?.find(
        (entry) => entry.contentType === 'terminal' && entry.entityId === terminalId
      )
      if (tab) {
        state?.closeUnifiedTab(tab.id)
      }
    }, first)
    await enableNativeChatSetting(orcaPage)
    await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
    const { tabId, worktreeId } = await activeTerminal(orcaPage)
    await expect.poll(() => isRoom(orcaPage, `tab:${tabId}`)).toBe(true)
    const { left, right } = await roomPanes(orcaPage, worktreeId)

    // No tabs yet: the room is split already, and its right side says "Nothing open yet".
    const empty = orcaPage.locator('[data-chat-room-cover="empty"]')
    await expect(empty).toHaveCount(1)
    await expect(empty).toContainText('Nothing open yet')
    await expect(orcaPage.locator('[data-chat-room-folded]')).toHaveCount(0)
    const full = await surfaceWidth(orcaPage, worktreeId)
    await expect.poll(() => bodyWidth(orcaPage, right)).toBeGreaterThan(full * 0.4)
    await expect.poll(() => bodyWidth(orcaPage, left)).toBeLessThan(full * 0.5)
    await orcaPage.screenshot({ path: '/tmp/forca-empty-room.png' })

    // The first page opens the room's right side, with the page in it.
    await openPage(electronApp, worktreeId, tabId, `${base}/one`)
    await expect.poll(() => rightStripTitles(orcaPage, worktreeId)).toEqual(['Page ONE'])
    await expect(empty).toHaveCount(0)
    await expect.poll(() => bodyWidth(orcaPage, right)).toBeGreaterThan(full * 0.4)
    await expect.poll(() => bodyWidth(orcaPage, left)).toBeLessThan(full * 0.5)
  } finally {
    server.close()
  }
})

test('a new room beside a terminal pane leaves that pane alone, out of sight until asked for', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    // The terminal that becomes the new chat, made first so it stays in the left pane.
    await createTerminalTabFromMenu(orcaPage)
    // The person's own split: a terminal (a dev server, say) in a pane on the right.
    const own = await orcaPage.evaluate((id) => {
      const state = window.__store?.getState()
      const groupId = state?.activeGroupIdByWorktree[id] ?? state?.groupsByWorktree[id]?.[0]?.id
      const right = groupId ? state?.createEmptySplitGroup(id, groupId, 'right') : null
      if (!state || !groupId || !right) {
        throw new Error('The split was not made')
      }
      const terminal = state.createTab(id, right, undefined, { activate: false })
      state.focusGroup(id, groupId)
      return { left: groupId, pane: right, terminalId: terminal.id }
    }, worktreeId)
    // Back to the left pane, where the chat-to-be is.
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ worktreeId, left }) => {
            const state = window.__store?.getState()
            if (state?.activeGroupIdByWorktree[worktreeId] !== left) {
              state?.focusGroup(worktreeId, left)
            }
            return state?.activeGroupIdByWorktree[worktreeId] === left
          },
          { worktreeId, left: own.left }
        )
      )
      .toBe(true)
    const ownStrip = orcaPage.locator(`[data-tab-group-strip-id="${own.pane}"]`)
    await expect(ownStrip.locator('[data-testid="sortable-tab"]')).toHaveCount(1)

    // A new chat on the left is a room. Read its terminal first: the room moves focus as it lays out.
    await enableNativeChatSetting(orcaPage)
    const { tabId } = await activeTerminal(orcaPage)
    await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
    await expect.poll(() => isRoom(orcaPage, `tab:${tabId}`)).toBe(true)
    const { right } = await roomPanes(orcaPage, worktreeId)

    // The room made its own side instead of taking the terminal's pane; that side starts empty.
    // The room fills the window: the terminal's pane is out of sight, its terminal untouched.
    expect(right).not.toBe(own.pane)
    await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(1)
    await expect(ownStrip).toHaveCount(0)
    // "Beside" on the terminal puts it beside the room, as a split (simple-screens.md step 6).
    const ownTab = await orcaPage.evaluate(
      ({ worktreeId, pane }) =>
        window.__store?.getState().groupsByWorktree[worktreeId]?.find((g) => g.id === pane)
          ?.activeTabId ?? '',
      { worktreeId, pane: own.pane }
    )
    await putBeside(orcaPage, worktreeId, ownTab)
    await expect(ownStrip.locator('[data-testid="sortable-tab"]')).toHaveCount(1)
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ worktreeId, pane }) => {
            const state = window.__store?.getState()
            const active = state?.groupsByWorktree[worktreeId]?.find((g) => g.id === pane)
            return (
              state?.unifiedTabsByWorktree[worktreeId]?.find(
                (tab) => tab.id === active?.activeTabId
              )?.entityId ?? ''
            )
          },
          { worktreeId, pane: own.pane }
        )
      )
      .toBe(own.terminalId)
    await expect.poll(() => bodyWidth(orcaPage, own.pane)).toBeGreaterThan(200)
    await orcaPage.screenshot({ path: '/tmp/forca-fix1-new-room.png' })

    // Its first page opens on the room's own right side; the terminal pane stays as it was.
    await openPage(electronApp, worktreeId, tabId, `${base}/first`)
    await expect.poll(() => rightStripTitles(orcaPage, worktreeId)).toEqual(['Page FIRST'])
    await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toHaveCount(0)
    await expect.poll(() => bodyWidth(orcaPage, right)).toBeGreaterThan(100)
    await expect(ownStrip.locator('[data-testid="sortable-tab"]')).toHaveCount(1)
    expect(await bodyWidth(orcaPage, own.pane)).toBeGreaterThan(200)
    await orcaPage.screenshot({ path: '/tmp/forca-fix1-first-tab.png' })
  } finally {
    server.close()
  }
})
