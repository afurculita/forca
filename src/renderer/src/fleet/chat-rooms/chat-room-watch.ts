import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { arrangeChatRoom, resetChatRoomSplit, showChatRoomSide } from './chat-room-actions'
import { chatRoomView, isChatRoomOn, sideHasOwnTab } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { chatOpenTabIds, workspaceOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { getChatTabOwner, useChatTabOwners } from './tab-owner-store'

// A room laid out again this soon after the last time is a loop; leave it as it is.
const ARRANGE_GUARD_MS = 1_000
const lastArranged = new Map<string, number>()

/** Owner rule for a new tab: one that lands in the right pane of a room on screen is that room's. */
export function chatRoomOwnerForNewTab(state: AppState, worktreeId: string, tab: Tab) {
  const view = chatRoomView(state, useChatRooms.getState(), worktreeId)
  return view && tab.groupId === view.right ? view.chat : null
}

/** The room chat the person is looking at, when its room is not laid out yet. */
function roomChatNeedingLayout(state: AppState): { worktreeId: string; tabId: string } | null {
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
  if (!tab || !chat || !isChatRoomOn(useChatRooms.getState(), chat)) {
    return null
  }
  const view = chatRoomView(state, useChatRooms.getState(), worktreeId)
  return view?.chatTabId === tab.id ? null : { worktreeId, tabId: tab.id }
}

function onStateChanged(state: AppState, previous: AppState): void {
  if (
    state.groupsByWorktree === previous.groupsByWorktree &&
    state.activeGroupIdByWorktree === previous.activeGroupIdByWorktree &&
    state.activeWorktreeId === previous.activeWorktreeId &&
    state.unifiedTabsByWorktree === previous.unifiedTabsByWorktree
  ) {
    return
  }
  const rooms = useChatRooms.getState()
  for (const worktreeId of Object.keys(rooms.panes)) {
    const view = chatRoomView(state, rooms, worktreeId)
    if (!view) {
      continue
    }
    const before = chatRoomView(previous, rooms, worktreeId)
    if (before?.chat !== view.chat) {
      // Another room came on screen: its side follows, after this update settles.
      queueMicrotask(() => showChatRoomSide(worktreeId))
      continue
    }
    const right = state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
    const active = right?.activeTabId
    if (active && getChatTabOwner(worktreeId, active)?.chat === view.chat) {
      rooms.setLastTab(view.chat, active)
    }
    const owned = chatOpenTabIds(
      workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
      view.chat
    )
    if (state.activeGroupIdByWorktree[worktreeId] === view.right && !sideHasOwnTab(right, owned)) {
      // A folded side is not drawn; keep focus on the chat.
      queueMicrotask(() => useAppStore.getState().focusGroup(worktreeId, view.left))
    }
  }
  const pending = roomChatNeedingLayout(state)
  if (pending) {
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

/** Forca fork: keeps rooms laid out and swaps their sides. Started with the owner watcher. */
export function registerFleetChatRooms(): () => void {
  const stop = useAppStore.subscribe(onStateChanged)
  document.addEventListener('dblclick', onDoubleClick)
  return () => {
    stop()
    document.removeEventListener('dblclick', onDoubleClick)
  }
}
