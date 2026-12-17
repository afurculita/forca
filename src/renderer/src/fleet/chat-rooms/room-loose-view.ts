// Forca fork: a page no open chat owns (it lists under Pages) that sits in a room's right pane.
// The room never shows it beside the chat, since the chat's sidebar tree does not list it. When
// the person picks it (Pages row, search), it fills the room's space alone; going back to the chat
// puts the chat's own view back, or "Nothing open yet".
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { chatSideTabIds, chatSideView, type ChatSideView } from './chat-room-model'
import { isLooseTab } from './loose-tab-model'
import { useChatRooms } from './chat-room-store'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** Workspaces whose room shows only its view because a loose page was picked there. */
const filledForLoose = new Set<string>()

/** The pane's active tab, when it is loose. */
export function looseActiveTab(
  state: Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree'>,
  worktreeId: string,
  paneId: string
): string | null {
  const active = state.groupsByWorktree[worktreeId]?.find(
    (group) => group.id === paneId
  )?.activeTabId
  if (!active) {
    return null
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const loose = isLooseTab({
    tabId: active,
    tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
    links: owners.links,
    shared: owners.shared
  })
  return loose ? active : null
}

/** Ends the "loose page alone" fill this module set, if any. */
function endLooseFill(worktreeId: string): void {
  const rooms = useChatRooms.getState()
  if (filledForLoose.delete(worktreeId) && rooms.sideOnly[worktreeId] === 'view') {
    rooms.setSideOnly(worktreeId, null)
  }
}

/** The loose page leaves the chat's side: the chat's own view comes back, focus kept where it is. */
function leaveLooseSide(state: AppState, view: ChatSideView, paneId: string): void {
  const { worktreeId } = view
  endLooseFill(worktreeId)
  const pane = state.groupsByWorktree[worktreeId]?.find((group) => group.id === paneId)
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const own = chatSideTabIds({
    order: pane?.tabOrder ?? [],
    links: owners.links,
    shared: owners.shared,
    chat: view.chat
  })
  const last = useChatRooms.getState().rooms[view.chat]?.lastTabId
  const target = last && own.includes(last) ? last : (own.at(-1) ?? null)
  const focused = state.activeGroupIdByWorktree[worktreeId]
  queueMicrotask(() => {
    const store = useAppStore.getState()
    if (target) {
      store.activateTab(target, { worktreeId, recordFocus: false })
    }
    // Activating moves focus to the pane; the person was elsewhere (the chat, mostly).
    const keep = target ? focused : focused === paneId && view.room ? view.left : focused
    if (keep && useAppStore.getState().activeGroupIdByWorktree[worktreeId] !== keep) {
      useAppStore.getState().focusGroup(worktreeId, keep)
    }
  })
}

/**
 * Called for each right-side pane of the chat on screen. True when its active tab is loose and was
 * settled here (the caller leaves the pane alone). Picked (its pane focused) in the room's main
 * right pane: the room shows only that view. Otherwise it gives way to the chat's own view.
 */
export function settleLooseView(state: AppState, view: ChatSideView, paneId: string): boolean {
  const { worktreeId } = view
  if (!looseActiveTab(state, worktreeId, paneId)) {
    if (paneId === view.right) {
      endLooseFill(worktreeId)
    }
    return false
  }
  const focused = state.activeGroupIdByWorktree[worktreeId] === paneId
  const fills = view.room && paneId === view.right
  if (focused && !fills) {
    // A plain chat's side, or a room's extra split: shown where it is, beside the chat.
    return true
  }
  if (focused) {
    const rooms = useChatRooms.getState()
    if (!filledForLoose.has(worktreeId)) {
      filledForLoose.add(worktreeId)
      rooms.setSideOnly(worktreeId, 'view')
      return true
    }
    if (rooms.sideOnly[worktreeId] === 'view') {
      return true
    }
  }
  leaveLooseSide(state, view, paneId)
  return true
}

/** "Show the chat again" (or its shortcut) on a loose page ends its fill: the chat's view returns. */
function onRoomsChanged(
  rooms: ReturnType<typeof useChatRooms.getState>,
  previous: ReturnType<typeof useChatRooms.getState>
): void {
  if (rooms.sideOnly === previous.sideOnly) {
    return
  }
  for (const worktreeId of filledForLoose) {
    if (rooms.sideOnly[worktreeId] === 'view') {
      continue
    }
    filledForLoose.delete(worktreeId)
    const state = useAppStore.getState()
    const view = chatSideView(state, rooms, worktreeId)
    if (view && looseActiveTab(state, worktreeId, view.right)) {
      leaveLooseSide(state, view, view.right)
    }
  }
}

/** Started with the room watcher (chat-room-watch.ts). */
export function registerLooseViewWatch(): () => void {
  return useChatRooms.subscribe(onRoomsChanged)
}
