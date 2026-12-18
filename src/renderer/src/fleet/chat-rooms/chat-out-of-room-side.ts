// Forca fork: nothing sits hidden on a room's right side, where the room on screen shows only its
// own chat's views. A new chat that lands there (started from the Start box while a room pane had
// focus), or one found there when its row is clicked, moves to the room's left pane, where a chat
// shows. A view another chat's agent opened there moves out to the person's own panes.
import { useAppStore } from '@/store/index'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatSideView, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import { moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'

/** Whether a pane is on a room's right side: its right pane, its bottom pane, or another split there. */
export function isRoomSidePane(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes | undefined,
  groupId: string
): boolean {
  return !!panes && groupId !== panes.left && roomRightPanes(layout, panes).includes(groupId)
}

/**
 * Moves a chat's conversation tab out of a room's right side into its left pane (through main, as
 * a drag does), then calls `done`. False, without calling `done`, when it is not there.
 */
export function bringChatOutOfRoomSide(
  worktreeId: string,
  tabId: string,
  done: () => void = () => {}
): boolean {
  const state = useAppStore.getState()
  const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find((entry) => entry.id === tabId)
  const panes = useChatRooms.getState().panes[worktreeId]
  if (
    !tab ||
    !panes ||
    // Native chats only: a terminal on a room's right side is one of its views.
    tab.contentType !== 'agent-session' ||
    !isRoomSidePane(state.layoutByWorktree[worktreeId], panes, tab.groupId)
  ) {
    return false
  }
  moveTabsToGroup(worktreeId, [{ tabId: tab.id, groupId: panes.left }], () => {
    useAppStore.getState().activateTab(tab.id, { worktreeId })
    done()
  })
  return true
}

/** The first pane outside the room (not its chat pane, not its right side), or null. */
export function paneOutsideRoom(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): string | null {
  if (!layout) {
    return null
  }
  const room = new Set([panes.left, ...roomRightPanes(layout, panes)])
  return layoutLeaves(layout).find((id) => !room.has(id)) ?? null
}

/**
 * A view `owner`'s agent opened that landed on the right side of another chat's room moves to the
 * person's own panes (through main), in the background. Without such a pane it stays (the room rules settle it).
 */
export function moveViewOutOfOtherRoom(worktreeId: string, tabId: string, owner: string): boolean {
  const state = useAppStore.getState()
  const rooms = useChatRooms.getState()
  const panes = rooms.panes[worktreeId]
  const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find((entry) => entry.id === tabId)
  const layout = state.layoutByWorktree[worktreeId]
  if (!tab || !panes || !isRoomSidePane(layout, panes, tab.groupId)) {
    return false
  }
  const side = chatSideView(state, rooms, worktreeId)
  if (!side || side.chat === owner) {
    return false
  }
  const target = paneOutsideRoom(layout, panes)
  if (!target) {
    return false
  }
  moveTabsToGroup(worktreeId, [{ tabId: tab.id, groupId: target }], () => {})
  return true
}
