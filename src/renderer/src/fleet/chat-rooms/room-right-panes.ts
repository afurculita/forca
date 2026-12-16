import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import type { RoomBottomPane } from './room-bottom-pane-store'

// Forca fork: a room's right side can be split (fleet/plans/shared-tabs.md, step 5). Every pane
// there belongs to the room: its strip filters to the room's tabs and has a shared section.

/**
 * The panes on a room's right side, first to last: the right pane, and any pane it was split into.
 * Just the right pane when the layout has no room split (yet).
 */
export function roomRightPanes(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): string[] {
  const found = findRoomSplit(layout, panes)
  return found && found.node.type === 'split' ? layoutLeaves(found.node.second) : [panes.right]
}

/** The right-side pane next to one that closes: the one after it, else the one before. */
export function neighbourRightPane(rightPanes: readonly string[], groupId: string): string | null {
  const index = rightPanes.indexOf(groupId)
  if (index === -1) {
    return null
  }
  return rightPanes[index + 1] ?? rightPanes[index - 1] ?? null
}

/** The bottom pane's id while it is still one of the room's right-side panes; null once it is gone. */
export function liveBottomPane(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  groupId: string | undefined
): string | null {
  return groupId && groupId !== panes.right && roomRightPanes(layout, panes).includes(groupId)
    ? groupId
    : null
}

/**
 * The layout drawn with a folded bottom pane left out: the split it ends shows its top half alone.
 * Only when that top half is one pane, so every other divider keeps its place (its path) in the
 * real layout. Else the layout as it is.
 */
export function foldBottomPane(layout: TabGroupLayoutNode, groupId: string): TabGroupLayoutNode {
  if (layout.type === 'leaf') {
    return layout
  }
  if (
    layout.second.type === 'leaf' &&
    layout.second.groupId === groupId &&
    layout.first.type === 'leaf'
  ) {
    return layout.first
  }
  const first = foldBottomPane(layout.first, groupId)
  const second = foldBottomPane(layout.second, groupId)
  return first === layout.first && second === layout.second ? layout : { ...layout, first, second }
}

export type RoomBottomPaneState = 'none' | 'shown' | 'folded'

/** Whether the workspace's rooms have a bottom pane, and whether it is folded. */
export function roomBottomPaneState(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  entry: RoomBottomPane | undefined
): RoomBottomPaneState {
  if (!liveBottomPane(layout, panes, entry?.groupId)) {
    return 'none'
  }
  return entry?.folded ? 'folded' : 'shown'
}
