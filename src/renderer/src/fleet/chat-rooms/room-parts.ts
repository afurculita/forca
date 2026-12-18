import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { chatSideTabIds, chatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { roomSplitAllowed, showTooBlock, type ShowTooBlock } from './room-parts-model'
import { livingChatKeys, roomHiddenPaneIds, roomRightPanes } from './room-right-panes'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

type PartsState = Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree'>

/**
 * Forca fork (fleet/plans/simple-screens.md, build step 3): the parts of a room's right side, first
 * to last, and the workspace's left room pane. Other rooms' own parts are left out; a folded bottom
 * pane still counts. Null while the workspace has no room panes.
 */
export function roomPartsFor(
  state: PartsState,
  worktreeId: string,
  chat: ChatKey
): { left: string; parts: string[] } | null {
  const panes = useChatRooms.getState().panes[worktreeId]
  if (!panes) {
    return null
  }
  const layout = state.layoutByWorktree[worktreeId]
  const view = { chat, left: panes.left, right: panes.right }
  const hidden = roomHiddenPaneIds({
    layout,
    view,
    byRoom: useRoomOwnPanes.getState().byRoom,
    living: livingChatKeys(state.unifiedTabsByWorktree[worktreeId] ?? []),
    bottom: undefined
  })
  const parts = roomRightPanes(layout, view).filter((id) => !hidden.includes(id))
  return { left: panes.left, parts }
}

/** The parts of the room in the workspace's left room pane. Null when it shows no room. */
export function roomPartsNow(
  state: PartsState,
  worktreeId: string
): { left: string; parts: string[] } | null {
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  return view?.room ? roomPartsFor(state, worktreeId, view.chat) : null
}

/** Why "Show too" cannot give this room tab its own part now, or null when it can. */
export function showTooBlockFor(
  state: PartsState,
  worktreeId: string,
  chat: ChatKey,
  tabId: string
): ShowTooBlock | null {
  const room = roomPartsFor(state, worktreeId, chat)
  const from = state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId
  if (!room || !from) {
    return null
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const order = state.groupsByWorktree[worktreeId]?.find((group) => group.id === from)?.tabOrder
  const tabsInFrom = chatSideTabIds({
    order: order ?? [],
    links: owners.links,
    shared: owners.shared,
    chat
  }).length
  return showTooBlock({ parts: room.parts, from, tabsInFrom })
}

/**
 * The tab-drag seam: whether dragging this tab onto a side of `groupId` may make a new pane there.
 * Inside a room, at most three parts, and a room tab never splits the chat side.
 */
export function roomTabSplitAllowed(worktreeId: string, tabId: string, groupId: string): boolean {
  const state = useAppStore.getState()
  const room = roomPartsNow(state, worktreeId)
  const from = state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId
  return !room || !from || roomSplitAllowed({ from, to: groupId, ...room })
}
