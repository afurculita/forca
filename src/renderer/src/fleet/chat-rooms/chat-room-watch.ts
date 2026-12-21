import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { ownWorkspaceKeys } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import {
  applyRoomRatio,
  arrangeChatRoom,
  resetChatRoomSplit,
  showChatRoomSide
} from './chat-room-actions'
import {
  chatRoomView,
  chatSideView,
  isChatRoomOn,
  pickOwnSideTab,
  chatSideTabIds,
  tabRowOrder,
  type ChatSideView
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { lastTabAmong } from './chat-room-saved'
import { dropOldRoomPartKeys } from './room-bottom-pane'
import { trackRoomPanes } from './room-panes-watch'
import { roomRightPanes } from './room-right-panes'
import { layOutNewChats, settleScreens } from './screen-watch'
import { gatherRoomTabs, moveLooseTabsOutOfRoom } from './room-move'
import { findOwnTab } from './workspace-tabs'
import {
  chatClosedTabs,
  workspaceOwners,
  type ChatKey,
  type TabOwnersByWorkspace
} from './tab-owner-model'
import { roomsWithLostRoot } from './room-root-panes'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'

// A room laid out again this soon after the last time is a loop; leave it as it is.
const ARRANGE_GUARD_MS = 1_000
const lastArranged = new Map<string, number>()

/**
 * Keeps a right-side pane on the tabs the left chat's side shows (its own and shared ones).
 * Upstream picks the most recent tab in a pane after a close, which can be another chat's; then
 * the nearest shown tab comes up instead.
 */
function keepOwnSide(
  state: AppState,
  previous: Pick<AppState, 'groupsByWorktree'>,
  view: ChatSideView,
  paneId: string
): void {
  const { worktreeId } = view
  const rooms = useChatRooms.getState()
  const right = state.groupsByWorktree[worktreeId]?.find((group) => group.id === paneId)
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const was = previous.groupsByWorktree[worktreeId]?.find((group) => group.id === paneId)
  const shownIn = (order: readonly string[] | undefined): string[] =>
    chatSideTabIds({
      order: order ?? [],
      links: owners.links,
      shared: owners.shared,
      chat: view.chat
    })
  const shownIds = shownIn(right?.tabOrder)
  const isShown = (id: string | null | undefined): id is string => !!id && shownIds.includes(id)
  const active = right?.activeTabId
  // Each part remembers the room's tab it shows, its own or a shared one, so the room comes back
  // as it was left (rooms-simplify.md rule 6).
  if (isShown(active)) {
    rooms.setLastTab(view.chat, active, (id) => right?.tabOrder.includes(id) === true)
  }
  if (shownIds.length === 0) {
    if (state.activeGroupIdByWorktree[worktreeId] === paneId) {
      // A folded side is not drawn; keep focus on the chat.
      queueMicrotask(() => useAppStore.getState().focusGroup(worktreeId, view.left))
    }
    return
  }
  const left = was?.activeTabId
  // Only when the pane just left a tab this side showed (open, or just closed): moves into the
  // pane settle on their own.
  const leftShown =
    !!left &&
    (shownIn(was?.tabOrder).includes(left) ||
      chatClosedTabs(owners, view.chat).some((entry) => entry.tabId === left))
  // A closed tab gives way to its neighbour in the part (rooms-simplify.md rule 5), not to the
  // tab upstream picks (the last one used): also for a terminal's ⌘W, which closes it its own way.
  const closed =
    !!left && !(state.unifiedTabsByWorktree[worktreeId] ?? []).some((t) => t.id === left)
  if (!leftShown || (isShown(active) && !closed)) {
    return
  }
  // The tab row as it was, with the tab that left in its place: the neighbour is then the one a
  // row's ✕ picks (room-tab-close.ts), not the next one in the pane's hidden order.
  const rowBefore = new Set(shownIn(was?.tabOrder))
  const target = pickOwnSideTab({
    previousOrder: tabRowOrder(
      (was?.tabOrder ?? []).filter((id) => id === left || rowBefore.has(id)),
      (id) => Object.hasOwn(owners.shared, id)
    ),
    previousActive: was?.activeTabId ?? null,
    own: (right?.tabOrder ?? []).filter(isShown),
    lastTabId: lastTabAmong(rooms.rooms[view.chat], shownIds)
  })
  if (target && target !== active) {
    queueMicrotask(() =>
      useAppStore.getState().activateTab(target, { worktreeId, recordFocus: false })
    )
  }
}

/**
 * The chat the person is looking at, when its room is not laid out yet. A room is the only way a
 * chat shows (2026-12-19), so a chat on screen that is not a room yet becomes one: an agent
 * session, or a terminal shown as a chat. A plain terminal stays a terminal.
 */
function roomChatNeedingLayout(
  state: AppState
): { worktreeId: string; tabId: string; chat: ChatKey } | null {
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return null
  }
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  const group = state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === groupId)
  const tab = group?.activeTabId
    ? state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === group.activeTabId)
    : undefined
  const chat = tab ? chatKeyForTab(tab) : null
  if (!tab || !chat) {
    return null
  }
  const isChat = tab.contentType === 'agent-session' || tab.viewMode === 'chat'
  if (!isChat && !isChatRoomOn(useChatRooms.getState(), chat)) {
    return null
  }
  const view = chatRoomView(state, useChatRooms.getState(), worktreeId)
  return view?.chatTabId === tab.id ? null : { worktreeId, tabId: tab.id, chat }
}

// What the room watch reads from the state before a change; it wakes only when one of these changes.
type RoomWatchState = Pick<
  AppState,
  | 'groupsByWorktree'
  | 'activeGroupIdByWorktree'
  | 'activeWorktreeId'
  | 'unifiedTabsByWorktree'
  | 'layoutByWorktree'
>

const roomWatchState = (state: AppState): RoomWatchState => ({
  groupsByWorktree: state.groupsByWorktree,
  activeGroupIdByWorktree: state.activeGroupIdByWorktree,
  activeWorktreeId: state.activeWorktreeId,
  unifiedTabsByWorktree: state.unifiedTabsByWorktree,
  layoutByWorktree: state.layoutByWorktree
})

function onStateChanged(state: AppState, previous: RoomWatchState): void {
  if (
    state.groupsByWorktree === previous.groupsByWorktree &&
    state.activeGroupIdByWorktree === previous.activeGroupIdByWorktree &&
    state.activeWorktreeId === previous.activeWorktreeId &&
    state.unifiedTabsByWorktree === previous.unifiedTabsByWorktree &&
    state.layoutByWorktree === previous.layoutByWorktree
  ) {
    return
  }
  // A closed main right pane is replaced first, so the views below see the right panes.
  trackRoomPanes(state, previous)
  // What the screen shows changes only on purpose; focus moving between panes never changes it.
  settleScreens(state, previous)
  // A chat the person starts fills the screen; where no room is laid out yet, it gets room panes.
  layOutNewChats(state, previous)
  const rooms = useChatRooms.getState()
  for (const worktreeId of Object.keys(rooms.panes)) {
    const view = chatSideView(state, rooms, worktreeId)
    if (!view) {
      continue
    }
    const before = chatSideView(previous, rooms, worktreeId)
    if (before?.chat !== view.chat) {
      // Another chat came on screen: its side follows, after this update settles, and its own
      // tabs left outside its right side come in.
      queueMicrotask(() => {
        showChatRoomSide(worktreeId)
        gatherRoomTabs(worktreeId)
      })
      continue
    }
    // Every pane on the room's right side (a split there too) keeps to the chat's tabs.
    for (const paneId of roomRightPanes(state.layoutByWorktree[worktreeId], view)) {
      keepOwnSide(state, previous, view, paneId)
    }
    if (view.room && state.layoutByWorktree[worktreeId] !== previous.layoutByWorktree[worktreeId]) {
      // A pane closing elsewhere reshapes the split tree; the room keeps its own width.
      queueMicrotask(() => applyRoomRatio(worktreeId, view.chat, view))
    }
  }
  const pending = roomChatNeedingLayout(state)
  if (pending) {
    if (!isChatRoomOn(useChatRooms.getState(), pending.chat)) {
      queueMicrotask(() => useChatRooms.getState().setOn(pending.chat, true))
    }
    const key = `${pending.worktreeId}\0${pending.tabId}`
    const now = Date.now()
    if (now - (lastArranged.get(key) ?? 0) > ARRANGE_GUARD_MS) {
      lastArranged.set(key, now)
      queueMicrotask(() => arrangeChatRoom(pending.worktreeId, pending.tabId))
    }
  }
}

/** Double-click on the room's divider resets its width (the divider is upstream's). */
function onDoubleClick(event: MouseEvent): void {
  const handle =
    event.target instanceof Element ? event.target.closest('.tab-group-split-resize-handle') : null
  const bodyId = (pane: Element | null | undefined): string | null =>
    pane?.querySelector('[data-tab-group-body-id]')?.getAttribute('data-tab-group-body-id') ?? null
  const left = bodyId(handle?.previousElementSibling)
  const right = bodyId(handle?.nextElementSibling)
  if (!left || !right) {
    return
  }
  for (const [worktreeId, panes] of Object.entries(useChatRooms.getState().panes)) {
    if (panes.left === left && panes.right === right) {
      resetChatRoomSplit(worktreeId)
      return
    }
  }
}

/** Drops saved rooms of terminal chats that are gone, once this window's tabs are loaded. */
function pruneRooms(state: AppState): void {
  const tabs = state.unifiedTabsByWorktree
  useChatRooms.getState().prune(
    (worktreeId) => tabs[worktreeId],
    (tabId) => findOwnTab(tabs, (tab) => tab.id === tabId)?.worktreeId ?? null
  )
}

type TabsLoadedState = Pick<AppState, 'workspaceSessionReady' | 'unifiedTabsByWorktree'>

const tabsLoadedState = (state: AppState): TabsLoadedState => ({
  workspaceSessionReady: state.workspaceSessionReady,
  unifiedTabsByWorktree: state.unifiedTabsByWorktree
})

function onTabsLoaded(state: AppState, previous: TabsLoadedState): void {
  const ready = state.workspaceSessionReady && !previous.workspaceSessionReady
  // A workspace loaded later (another host, another window's hand-over) is checked then.
  const grew =
    state.workspaceSessionReady &&
    state.unifiedTabsByWorktree !== previous.unifiedTabsByWorktree &&
    ownWorkspaceKeys(state.unifiedTabsByWorktree).length >
      ownWorkspaceKeys(previous.unifiedTabsByWorktree).length
  if (ready || grew) {
    pruneRooms(state)
  }
  if (ready) {
    // Older layouts may still hold tabs that left their room in the room's panes.
    moveLooseTabsOutOfRoom()
  }
}

const ownsIn =
  (byWorkspace: TabOwnersByWorkspace) =>
  (chat: ChatKey, tabId: string): boolean =>
    Object.values(byWorkspace).some((owners) => owners.links[tabId]?.chat === chat)

/** A room's parent that leaves the room (moved out, shared, given away or closed) stops being its parent. */
function watchRoomRoots(): () => void {
  return useChatTabOwners.subscribe((owners, previous) => {
    if (owners.byWorkspace === previous.byWorkspace) {
      return
    }
    const rooms = useChatRooms.getState()
    const lost = roomsWithLostRoot(rooms, ownsIn(previous.byWorkspace), ownsIn(owners.byWorkspace))
    lost.forEach((chat) => rooms.setRoot(chat, null))
  })
}

/** Forca fork: keeps rooms laid out and swaps their sides. Started with the owner watcher. */
export function registerFleetChatRooms(): () => void {
  dropOldRoomPartKeys()
  let roomsBefore = roomWatchState(useAppStore.getState())
  const stop = subscribeAppStoreKeys(
    [
      'groupsByWorktree',
      'activeGroupIdByWorktree',
      'activeWorktreeId',
      'unifiedTabsByWorktree',
      'layoutByWorktree'
    ],
    () => {
      const state = useAppStore.getState()
      const previous = roomsBefore
      roomsBefore = roomWatchState(state)
      onStateChanged(state, previous)
    }
  )
  let tabsBefore = tabsLoadedState(useAppStore.getState())
  const stopPrune = subscribeAppStoreKeys(
    ['workspaceSessionReady', 'unifiedTabsByWorktree'],
    () => {
      const state = useAppStore.getState()
      const previous = tabsBefore
      tabsBefore = tabsLoadedState(state)
      onTabsLoaded(state, previous)
    }
  )
  if (useAppStore.getState().workspaceSessionReady) {
    pruneRooms(useAppStore.getState())
  }
  const stopRoots = watchRoomRoots()
  document.addEventListener('dblclick', onDoubleClick)
  return () => {
    stop()
    stopPrune()
    stopRoots()
    document.removeEventListener('dblclick', onDoubleClick)
  }
}
