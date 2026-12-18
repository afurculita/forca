import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { findRoomSplit, type ChatRoomPanes } from './chat-room-model'
import { roomRightPanes } from './room-right-panes'
import { isPaneHiddenByScreen } from './screen-state'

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

/** Whether a pane is out of sight now, behind what the screen shows (screen-model.ts). */
export function isPaneHiddenByRoom(
  state: Pick<
    AppState,
    'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree' | 'activeGroupIdByWorktree'
  >,
  worktreeId: string,
  groupId: string
): boolean {
  return isPaneHiddenByScreen(state, worktreeId, groupId)
}
