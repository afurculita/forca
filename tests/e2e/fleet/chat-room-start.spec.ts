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

// Forca fork only (fleet/plans/spaces-rooms.md, step 4): a chat starts as Chat or Room, picked in
// the prompt box before the first message, and a chat that opened 3 tabs is offered a room once.

const ROOMS_KEY = 'forca.chatRooms.rooms.v1'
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

/** Where every tab of a workspace sits: its pane and its place in that pane's strip. */
function placements(page: Page, worktreeId: string): Promise<Record<string, string>> {
  return page.evaluate((id) => {
    const result: Record<string, string> = {}
    for (const group of window.__store?.getState().groupsByWorktree[id] ?? []) {
      group.tabOrder.forEach((tabId, index) => {
        result[tabId] = `${group.id}:${index}`
      })
    }
    return result
  }, worktreeId)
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

test('a new chat starts as a room, and Chat or Room can be picked before the first message', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  // A terminal made now (after the first one is up), shown as a chat with no message yet.
  await waitForActivePaneHookDescriptor(orcaPage)
  await createTerminalTabFromMenu(orcaPage)
  await enableNativeChatSetting(orcaPage)
  await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
  const { tabId, paneKey, worktreeId } = await activeTerminal(orcaPage)
  const chat = `tab:${tabId}`

  const trigger = orcaPage.locator('[data-chat-room-start]')
  const folded = orcaPage.locator('[data-chat-room-folded]')
  const empty = orcaPage.locator('[data-chat-room-cover="empty"]')
  await expect(trigger).toBeVisible()
  // The built-in default is Room: a new chat with no message becomes a room by itself.
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'room')
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
  // A room with nothing open shows its right side, saying so, instead of folding it away.
  await expect(empty).toHaveCount(1)
  await expect(folded).toHaveCount(0)

  const menu = orcaPage.locator('[data-chat-room-start-menu]')
  const pick = async (name: RegExp): Promise<void> => {
    await trigger.click()
    await expect(menu).toBeVisible()
    await menu.getByRole('menuitemradio', { name }).click()
  }
  // The first terminal shares the chat's pane, so the room took a pane of its own beside it.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(3)
  await pick(/Chat/)
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'chat')
  await expect(folded).toHaveCount(0)
  await expect(empty).toHaveCount(0)
  // Back to Chat, the room's empty right side closes; the chat keeps its own pane.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(2)

  await trigger.click()
  await expect(menu).toBeVisible()
  // Let the menu's open animation finish, so the screenshot shows it fully drawn.
  await menu.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished))
  )
  await orcaPage.screenshot({ path: '/tmp/forca-step4-switch.png' })
  await menu.getByRole('menuitemradio', { name: /Room/ }).click()
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'room')
  await expect(empty).toHaveCount(1)

  // "Make this my default" saves Room as the person's own pick.
  await trigger.click()
  await menu.locator('[data-chat-room-start-default]').click()
  await expect
    .poll(() => orcaPage.evaluate((key) => localStorage.getItem(key), DEFAULT_KEY))
    .toBe(JSON.stringify({ mode: 'room', picked: true }))

  // Once the chat has a message, the switch is gone; the room stays.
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
  await expect(trigger).toHaveCount(0)
  expect(await isRoom(orcaPage, chat)).toBe(true)

  // "Make it a chat" with nothing open on the right closes that empty side too.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(3)
  await orcaPage.locator(`[data-chat-room-menu="${chat}"]`).click()
  await orcaPage.getByRole('menuitem', { name: 'Make it a chat' }).click()
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(2)
})

test('a chat with 3 open tabs is offered a room once, and Undo turns it back', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const { tabId, terminalId, paneKey, worktreeId } = await activeTerminal(orcaPage)
    const chat = `tab:${tabId}`
    // Pages the person opens from the chat; an agent's pages would make it a room at once.
    const asChat = { tabId, terminalId, key: chat }
    const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-offer-')), 'chat.jsonl')
    writeFileSync(
      transcriptPath,
      claudeTranscriptLines({
        sessionId: 'e2e-offer-session',
        userText: 'Look these up.',
        assistantText: 'I opened three pages.'
      })
    )
    await enableNativeChatSetting(orcaPage)
    await seedClaudeProviderSession(orcaPage, {
      paneKey,
      worktreeId,
      sessionId: 'e2e-offer-session',
      transcriptPath
    })
    await toggleTerminalTabToChatView(orcaPage, { tabId: terminalId, worktreeId })
    await expect(orcaPage.getByText('I opened three pages.')).toBeVisible()
    // A chat that already has messages keeps its mode under the Room default, and has no switch.
    expect(await isRoom(orcaPage, chat)).toBe(false)
    await expect(orcaPage.locator('[data-chat-room-start]')).toHaveCount(0)

    const offer = orcaPage.locator('[data-chat-room-offer]')
    for (const name of ['one', 'two']) {
      await openPageFromChat(electronApp, orcaPage, worktreeId, asChat, `${base}/${name}`)
    }
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    await expect(orcaPage.locator('[data-chat-tab-chip]')).toHaveCount(2)
    await expect(offer).toHaveCount(0)
    // From 2 open tabs the chip row offers "Make it a room".
    const chipLink = orcaPage.locator('[data-chat-room-open]:visible')
    await expect(chipLink).toHaveText('Make it a room')

    await openPageFromChat(electronApp, orcaPage, worktreeId, asChat, `${base}/three`)
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    await expect(offer).toBeVisible()
    await expect(offer).toContainText('This chat opened 3 pages. Keep them together in a room?')
    // The offer asks; the chip row's link waits, so the action shows once.
    await expect(chipLink).toHaveCount(0)
    await orcaPage.screenshot({ path: '/tmp/forca-fix2-offer.png' })
    const before = await placements(orcaPage, worktreeId)
    const panesBefore = await groupCount(orcaPage, worktreeId)

    await offer.getByRole('button', { name: 'Make it a room' }).click()
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
    const moved = orcaPage.locator('[data-chat-room-moved]')
    await expect(moved).toContainText('Moved 3 tabs into this room')
    await expect(offer).toHaveCount(0)
    // The right strip keeps the order the pages were opened in.
    await expect
      .poll(() => rightStripTitles(orcaPage, worktreeId))
      .toEqual(['Page ONE', 'Page TWO', 'Page THREE'])
    await orcaPage.screenshot({ path: '/tmp/forca-step4-moved.png' })

    await moved.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
    await expect(moved).toHaveCount(0)
    // Undo puts every tab back in its pane and place, and the room's side goes.
    await expect.poll(() => placements(orcaPage, worktreeId)).toEqual(before)
    await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(panesBefore)
    // It asked once: back as a chat, the offer does not come again.
    await expect(orcaPage.locator('[data-fleet-chat-tab-chips]')).toBeVisible()
    await expect(offer).toHaveCount(0)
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

    // A new chat on the left starts as a room (the default).
    await enableNativeChatSetting(orcaPage)
    await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
    const { tabId } = await activeTerminal(orcaPage)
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
