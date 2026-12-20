import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { currentChatRoomView, selectChatRoomTab } from './chat-room-actions'
import { stepTabId, type ChatRoomView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import {
  EMPTY_PLACE_HISTORY,
  stepPlaceHistory,
  visitPlace,
  type Place,
  type PlaceHistory
} from '../forca-url/history/place-history-model'
import { reopensFromAddress, tabAddress } from '../forca-url/history/place-history'
import { roomRightPanes } from './room-right-panes'
import { roomTabRows } from './room-tree-model'
import { chatOpenTabIds, workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { isRoomOnScreen } from './screen-state'

// Forca fork: a room's keys and focus (fleet/plans/room-tree.md, step 5).

function roomOnScreen(): ChatRoomView | null {
  const worktreeId = useAppStore.getState().activeWorktreeId
  // A room out of sight (the person's own panes on screen) takes no room keys.
  return worktreeId && isRoomOnScreen(worktreeId) ? currentChatRoomView(worktreeId) : null
}

/** The tab selected in the room's focused right-side pane, or in its first one. */
function shownInRoom(state: AppState, view: ChatRoomView): string | null {
  const focused = state.activeGroupIdByWorktree[view.worktreeId]
  const pane =
    focused && roomRightPanes(state.layoutByWorktree[view.worktreeId], view).includes(focused)
      ? focused
      : view.right
  return (
    state.groupsByWorktree[view.worktreeId]?.find((group) => group.id === pane)?.activeTabId ?? null
  )
}

function liveTabIds(state: AppState, worktreeId: string): Set<string> {
  return new Set((state.unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => tab.id))
}

/**
 * The room's views in sidebar order: the Shared group first, then its tabs flat, pane by pane, in
 * each tab row's order (fleet/plans/simple-screens.md).
 */
export function roomViewOrder(state: AppState, worktreeId: string, chat: ChatKey): string[] {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const live = liveTabIds(state, worktreeId)
  const shared = (state.unifiedTabsByWorktree[worktreeId] ?? [])
    .filter((tab) => Object.hasOwn(owners.shared, tab.id))
    .map((tab) => tab.id)
  const panes = useChatRooms.getState().panes[worktreeId]
  const own = roomTabRows(
    chatOpenTabIds(owners, chat).filter((id) => live.has(id)),
    state.groupsByWorktree[worktreeId] ?? [],
    panes ? roomRightPanes(state.layoutByWorktree[worktreeId], panes) : []
  )
  return [...shared, ...own.flat()]
}

/** ⌃Tab and ⌃⇧Tab in a room step through its tabs in sidebar (and tab row) order. False outside a room. */
export function stepFleetChatRoomTab(direction: 1 | -1): boolean {
  const view = roomOnScreen()
  if (!view) {
    return false
  }
  const state = useAppStore.getState()
  const next = stepTabId(
    roomViewOrder(state, view.worktreeId, view.chat),
    shownInRoom(state, view),
    direction
  )
  if (next) {
    selectChatRoomTab(view.worktreeId, view.chatTabId, next)
  }
  return true
}

/** ⌘\: hides the room's view so only the chat shows, or shows it again. False outside a room. */
export function toggleFleetRoomView(): boolean {
  const view = roomOnScreen()
  if (!view) {
    return false
  }
  const rooms = useChatRooms.getState()
  rooms.setSideOnly(view.worktreeId, rooms.sideOnly[view.worktreeId] === 'chat' ? null : 'chat')
  return true
}

/**
 * Window only: each room's history of views looked at, with each view's address (FOR-432), so a
 * view closed since opens again from it.
 */
const histories = new Map<ChatKey, PlaceHistory>()

function shownPlace(state: AppState, view: ChatRoomView): Place | null {
  const tabId = shownInRoom(state, view)
  const tab = tabId
    ? state.unifiedTabsByWorktree[view.worktreeId]?.find((entry) => entry.id === tabId)
    : undefined
  return tab
    ? { worktreeId: view.worktreeId, tabId: tab.id, url: tabAddress(state, view.worktreeId, tab) }
    : null
}

// Runs only when the panes, the workspace or a page's address change (registerRoomHistory's keys).
function recordShownView(): void {
  const state = useAppStore.getState()
  const view = state.activeWorktreeId ? currentChatRoomView(state.activeWorktreeId) : null
  const shown = view ? shownPlace(state, view) : null
  if (view && shown) {
    histories.set(view.chat, visitPlace(histories.get(view.chat) ?? EMPTY_PLACE_HISTORY, shown))
  }
}

/** ⌃⌘[ and ⌃⌘]: back and forward through the views looked at in the room. False outside a room. */
export function stepFleetRoomHistory(direction: 1 | -1): boolean {
  const view = roomOnScreen()
  if (!view) {
    return false
  }
  const state = useAppStore.getState()
  const shown = shownPlace(state, view)
  const live = liveTabIds(state, view.worktreeId)
  const start = histories.get(view.chat) ?? EMPTY_PLACE_HISTORY
  const step = stepPlaceHistory(
    shown ? visitPlace(start, shown) : start,
    direction,
    (place) =>
      place.tabId !== shown?.tabId && (live.has(place.tabId) || reopensFromAddress(place.url))
  )
  if (step) {
    histories.set(view.chat, step.history)
    goToRoomPlace(view, step.place, live)
  }
  return true
}

/** Shows a view still open in the room, or opens a closed one again from its address. */
function goToRoomPlace(view: ChatRoomView, place: Place, live: Set<string>): void {
  if (live.has(place.tabId)) {
    selectChatRoomTab(view.worktreeId, view.chatTabId, place.tabId)
  } else if (place.url) {
    const url = place.url
    void import('../forca-url/navigate-forca-url').then(({ navigateForcaUrl }) =>
      navigateForcaUrl(url)
    )
  }
}

/** Starts recording what each room shows. */
export function registerRoomHistory(): () => void {
  return subscribeAppStoreKeys(
    ['groupsByWorktree', 'activeWorktreeId', 'browserTabsByWorktree'],
    recordShownView
  )
}

/**
 * Close seam: closing the view on screen in a room shows its parent first, when the parent is still
 * open (fleet/plans/room-tree.md: "Closing a view … puts focus on its parent"). The view then closes
 * off screen, so the pane does not jump to its neighbour.
 */
export function showRoomParentBeforeClose(worktreeId: string, tabId: string): void {
  const view = currentChatRoomView(worktreeId)
  const state = useAppStore.getState()
  if (!view || shownInRoom(state, view) !== tabId) {
    return
  }
  const link = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId]
  const parent = link?.chat === view.chat ? link.from : undefined
  if (parent && liveTabIds(state, worktreeId).has(parent)) {
    selectChatRoomTab(worktreeId, view.chatTabId, parent)
  }
}
