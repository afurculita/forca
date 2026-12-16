import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'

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
