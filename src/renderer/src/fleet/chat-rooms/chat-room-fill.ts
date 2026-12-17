import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatRoomView, findRoomSplit, type ChatRoomPanes } from './chat-room-model'
import { roomRightPanes } from './room-right-panes'
import { useChatRooms } from './chat-room-store'

/**
 * The layout as drawn while a room fills the window: its split alone, with the split's place in
 * the real layout (dividers save their size by place). Null when the room's split is the whole
 * layout already, or is not in it.
 */
export function filledRoomLayout(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): { layout: TabGroupLayoutNode; path: string } | null {
  const found = findRoomSplit(layout, panes)
  return found && found.path !== '' ? { layout: found.node, path: found.path } : null
}

/** Whether a pane is out of sight because a room fills the window. */
export function isHiddenByFilledRoom(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  groupId: string
): boolean {
  return (
    groupId !== panes.left &&
    !roomRightPanes(layout, panes).includes(groupId) &&
    filledRoomLayout(layout, panes) !== null
  )
}

/** Whether a pane is out of sight now because the room on screen fills the window. */
export function isPaneHiddenByRoom(
  state: Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree'>,
  worktreeId: string,
  groupId: string
): boolean {
  const rooms = useChatRooms.getState()
  if (!rooms.filled[worktreeId]) {
    return false
  }
  const view = chatRoomView(state, rooms, worktreeId)
  return view ? isHiddenByFilledRoom(state.layoutByWorktree[worktreeId], view, groupId) : false
}
