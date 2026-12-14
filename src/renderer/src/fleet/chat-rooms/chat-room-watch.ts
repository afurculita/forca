import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { arrangeChatRoom, resetChatRoomSplit, showChatRoomSide } from './chat-room-actions'
import {
  chatRoomView,
  chatSideView,
  isChatRoomOn,
  pickOwnSideTab,
  sideHasOwnTab,
  type ChatSideView
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { chatClosedTabs, chatOpenTabIds, workspaceOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'

// A room laid out again this soon after the last time is a loop; leave it as it is.
const ARRANGE_GUARD_MS = 1_000
const lastArranged = new Map<string, number>()

/**
 * Owner rule for a new tab: one that lands in the right room pane belongs to the chat on the left,
 * room or plain chat (the right pane shows only that chat's tabs, so anything else would vanish).
 */
export function chatRoomOwnerForNewTab(state: AppState, worktreeId: string, tab: Tab) {
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  return view && tab.groupId === view.right ? view.chat : null
}

/**
 * Keeps the right pane on the left chat's own tabs. Upstream picks the most recent tab in a pane
 * after a close, which can be another chat's; then the chat's nearest own tab shows instead.
 */
function keepOwnSide(state: AppState, previous: AppState, view: ChatSideView): void {
  const { worktreeId } = view
  const rooms = useChatRooms.getState()
  const right = state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const ownIds = chatOpenTabIds(owners, view.chat)
  const isOwn = (id: string | null | undefined): id is string => !!id && ownIds.includes(id)
  const active = right?.activeTabId
  if (isOwn(active)) {
    rooms.setLastTab(view.chat, active)
  }
  if (!sideHasOwnTab(right, ownIds)) {
    if (state.activeGroupIdByWorktree[worktreeId] === view.right) {
      // A folded side is not drawn; keep focus on the chat.
      queueMicrotask(() => useAppStore.getState().focusGroup(worktreeId, view.left))
    }
    return
  }
  const was = previous.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
  const left = was?.activeTabId
  // Only when the pane just left one of the chat's tabs (open, or just closed): moves into the
  // pane settle on their own.
  const leftOwn =
    !!left &&
    (ownIds.includes(left) ||
      chatClosedTabs(owners, view.chat).some((entry) => entry.tabId === left))
  if (isOwn(active) || !leftOwn) {
    return
  }
  const target = pickOwnSideTab({
    previousOrder: was?.tabOrder ?? [],
    previousActive: was?.activeTabId ?? null,
    own: (right?.tabOrder ?? []).filter(isOwn),
    lastTabId: rooms.rooms[view.chat]?.lastTabId ?? null
  })
  if (target) {
    queueMicrotask(() =>
      useAppStore.getState().activateTab(target, { worktreeId, recordFocus: false })
    )
  }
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
    const view = chatSideView(state, rooms, worktreeId)
    if (!view) {
      continue
    }
    const before = chatSideView(previous, rooms, worktreeId)
    if (before?.chat !== view.chat) {
      // Another chat came on screen: its side follows, after this update settles.
      queueMicrotask(() => showChatRoomSide(worktreeId))
      continue
    }
    keepOwnSide(state, previous, view)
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
