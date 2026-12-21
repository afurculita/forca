import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { makeChat, roomPanes, newTerminalTab } from './chat-room-e2e-setup'
import { turnSpacesOn } from './spaces-e2e-setup'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, startChat } from './room-two-chats-e2e-setup'

// Forca fork only: one screen model (fleet/plans/simple-screens.md, build step 5). The screen
// shows the room or the person's own panes, and changes only when the person asks: focus moving
// between the room's panes (its bottom pane too) never changes it.

const T = { timeout: 30_000 }

// A fake `claude` answers the chats started from the Start box.
test.use({ orcaAppExtraEnv: stubPathEnv })

function groupOf(page: Page, worktreeId: string, tabId: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store?.getState().unifiedTabsByWorktree[worktreeId]?.find((t) => t.id === tabId)
        ?.groupId ?? '',
    { worktreeId, tabId }
  )
}

function focusPane(page: Page, worktreeId: string, groupId: string): Promise<void> {
  return page.evaluate(
    ({ worktreeId, groupId }) => window.__store?.getState().focusGroup(worktreeId, groupId),
    { worktreeId, groupId }
  )
}

function focusedPane(page: Page, worktreeId: string): Promise<string> {
  return page.evaluate(
    (id) => window.__store?.getState().activeGroupIdByWorktree[id] ?? '',
    worktreeId
  )
}

/** What the screen shows, as saved: 'room', 'own' or 'split'. */
function savedScreen(page: Page, worktreeId: string): Promise<string> {
  return page.evaluate(
    (id) => JSON.parse(localStorage.getItem('forca.screens.v1') ?? '{}')?.screens?.[id]?.kind ?? '',
    worktreeId
  )
}

test('the screen changes only on purpose: focus moving inside a room never drops it', async ({
  orcaPage
}) => {
  // A chat, a terminal, the room's panes and a bottom pane each wait on main's layout frames.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
  await enableNativeChatSetting(orcaPage)
  await turnSpacesOn(orcaPage)
  // The person's terminal first, then a chat sharing its pane (a chat is a room at once).
  await newTerminalTab(orcaPage)
  const chat = await makeChat(orcaPage, worktreeId, 'screen')
  const own = await orcaPage.evaluate(
    ({ id, chatTabId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[id]?.find(
          (tab) => tab.contentType === 'terminal' && tab.id !== chatTabId
        )?.id ?? '',
    { id: worktreeId, chatTabId: chat.tabId }
  )
  expect(own).not.toBe('')
  const ownPane = await groupOf(orcaPage, worktreeId, own)

  // The room comes on screen and fills the window.
  await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
  await makeChatRoom(orcaPage, chat.key)
  const { left, right } = await roomPanes(orcaPage, worktreeId)
  await expect.poll(() => groupOf(orcaPage, worktreeId, chat.tabId), T).toBe(left)
  const body = (pane: string) => orcaPage.locator(`[data-tab-group-body-id="${pane}"]`)
  const roomShown = async (): Promise<void> => {
    await expect(body(left)).toHaveCount(1, T)
    await expect(body(ownPane)).toHaveCount(0, T)
  }
  await roomShown()

  // A room with no tabs draws its chat alone, so it gets a terminal of its own first.
  await newTerminalTab(orcaPage)
  await expect(body(right)).toHaveCount(1, T)

  // Its right side gets a bottom pane. Focus moves between the room's panes: the screen stays.
  const bottom = await orcaPage.evaluate(
    ({ id, pane }) => window.__store?.getState().createEmptySplitGroup(id, pane, 'down') ?? '',
    { id: worktreeId, pane: right }
  )
  expect(bottom).not.toBe('')
  // (An empty right-side pane hands focus back to the chat by itself; the screen stays all along.)
  const roomPaneIds = [left, right, bottom]
  for (const pane of [right, left, bottom, right, bottom]) {
    await focusPane(orcaPage, worktreeId, pane)
    await roomShown()
    expect(await savedScreen(orcaPage, worktreeId)).toBe('room')
  }
  await expect(body(bottom)).toHaveCount(1)

  // Focus moved to a pane out of sight by code (not the person): the screen stays, and focus
  // goes back into the room.
  await focusPane(orcaPage, worktreeId, ownPane)
  await expect
    .poll(async () => roomPaneIds.includes(await focusedPane(orcaPage, worktreeId)), T)
    .toBe(true)
  await roomShown()
  expect(await savedScreen(orcaPage, worktreeId)).toBe('room')

  // The person clicks their own terminal in the sidebar: their panes show, the room does not.
  await orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).first().click()
  await expect(body(ownPane)).toHaveCount(1, T)
  await expect(body(left)).toHaveCount(0, T)
  await expect(body(bottom)).toHaveCount(0, T)
  await expect.poll(() => savedScreen(orcaPage, worktreeId), T).toBe('own')
  // One highlight, one meaning (FOR-454): only the row of what is on screen is lit.
  const ownRow = orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).first()
  const chatGlass = orcaPage
    .locator(`[data-forca-space-chat^="${chat.terminalId}:"] [data-forca-chat-glass]`)
    .first()
  await expect(ownRow).toHaveAttribute('data-forca-active-glass', 'true', T)
  await expect(chatGlass).toHaveAttribute('data-forca-chat-glass', 'off', T)
  await orcaPage.screenshot({ path: '/tmp/forca-one-screen-own.png' })

  // The chat's row brings the room back, its chat on the left.
  await chatGlass.click()
  await roomShown()
  await expect(body(bottom)).toHaveCount(1)
  expect(await groupOf(orcaPage, worktreeId, chat.tabId)).toBe(left)
  await expect.poll(() => savedScreen(orcaPage, worktreeId), T).toBe('room')
  await expect(chatGlass).toHaveAttribute('data-forca-chat-glass', 'on', T)
  await expect(ownRow).not.toHaveAttribute('data-forca-active-glass', 'true', T)
  await orcaPage.screenshot({ path: '/tmp/forca-one-screen-room.png' })
})

test('a new chat from the Start box takes the whole screen, with no stale highlight (FOR-463)', async ({
  electronApp,
  orcaPage
}) => {
  // Why: two chats start in the real app, and the room waits for main to move tabs.
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    const own = await terminal('own shell', {})
    const ownRow = orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).first()
    await expect(ownRow).toBeVisible(T)
    const ownPane = await groupOf(orcaPage, wt, own)

    // Chat A's room, with a page its agent opened selected on the right.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    await makeChatRoom(orcaPage, `session:${a}`)
    const checkout = await openPage('checkout', { ORCA_AGENT_SESSION_ID: a })
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: checkout }
    )
    const checkoutRow = orcaPage.locator(`[data-chat-room-tree-row="${checkout}"]`).first()
    await expect(checkoutRow).toHaveAttribute('data-forca-active-glass', 'true', T)
    const { left } = await roomPanes(orcaPage, wt)

    // Chat B from the Start box (no pages yet, so no room), then its row clicked.
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    const chatRow = (text: string) =>
      orcaPage.locator('[data-forca-space-chat]').filter({ hasText: text }).first()
    const chatB = await orcaPage.evaluate(
      ({ wt, b }) =>
        window.__store!.getState().unifiedTabsByWorktree[wt]?.find((t) => t.entityId === b)?.id ??
        '',
      { wt, b }
    )
    expect(chatB).not.toBe('')
    // Started, it is in the room's left pane and fills the screen before any click.
    await expect.poll(() => groupOf(orcaPage, wt, chatB), T).toBe(left)
    await expect(orcaPage.locator(`[data-tab-group-body-id="${ownPane}"]`)).toHaveCount(0, T)
    await chatRow('Write the release notes').getByText('Write the release notes').first().click()
    await expect.poll(() => groupOf(orcaPage, wt, chatB), T).toBe(left)

    // Chat B fills the screen: no own terminal beside it, and nothing of chat A.
    const body = (pane: string) => orcaPage.locator(`[data-tab-group-body-id="${pane}"]`)
    await expect(body(left)).toHaveCount(1, T)
    await expect(body(ownPane)).toHaveCount(0, T)
    await expect.poll(() => savedScreen(orcaPage, wt), T).toBe('room')
    const glass = (text: string) => chatRow(text).locator('[data-forca-chat-glass]').first()
    await expect(glass('Write the release notes')).toHaveAttribute('data-forca-chat-glass', 'on', T)
    await expect(glass('Fix the checkout bug')).toHaveAttribute('data-forca-chat-glass', 'off', T)
    // Only rows of what is really on screen light up: not chat A's page, not the own terminal.
    await expect(checkoutRow).not.toHaveAttribute('data-forca-active-glass', 'true', T)
    await expect(ownRow).not.toHaveAttribute('data-forca-active-glass', 'true', T)
    await orcaPage.screenshot({ path: '/tmp/forca-one-screen-new-chat.png' })
  } finally {
    close()
  }
})

test('a new chat in a workspace with no room gets its own panes and fills the screen', async ({
  electronApp,
  orcaPage
}) => {
  // Why: a chat starts in the real app, and its room panes wait on main's layout frames.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // Only the person's own terminal: no room panes yet.
    const own = await terminal('own shell', {})
    const ownPane = await groupOf(orcaPage, wt, own)
    const hasRoomPanes = await orcaPage.evaluate(
      (id) => !!JSON.parse(localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}')?.panes?.[id],
      wt
    )
    expect(hasRoomPanes).toBe(false)

    const a = await startChat(orcaPage, wt, 'Plan the onboarding emails')
    const chatTab = await orcaPage.evaluate(
      ({ wt, a }) =>
        window.__store!.getState().unifiedTabsByWorktree[wt]?.find((t) => t.entityId === a)?.id ??
        '',
      { wt, a }
    )
    expect(chatTab).not.toBe('')

    // The chat sits in the room's left pane, not beside the terminal, and fills the screen.
    const { left } = await roomPanes(orcaPage, wt)
    expect(left).not.toBe(ownPane)
    await expect.poll(() => groupOf(orcaPage, wt, chatTab), T).toBe(left)
    await expect.poll(() => savedScreen(orcaPage, wt), T).toBe('room')
    const body = (pane: string) => orcaPage.locator(`[data-tab-group-body-id="${pane}"]`)
    await expect(body(left)).toHaveCount(1, T)
    await expect(body(ownPane)).toHaveCount(0, T)
    // The terminal is still there, one click away: its row shows it alone.
    const ownRow = orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).first()
    await ownRow.click()
    await expect(body(ownPane)).toHaveCount(1, T)
    await expect(body(left)).toHaveCount(0, T)
    await orcaPage.screenshot({ path: '/tmp/forca-one-screen-new-chat-no-room.png' })
  } finally {
    close()
  }
})
