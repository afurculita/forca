import type { DragEndEvent } from '@dnd-kit/core'
import { isTabDragData } from '@/components/tab-group/drag/tab-drag-data'
import { useAppStore } from '@/store/index'
import { currentChatRoomView } from './chat-room-actions'
import { roomRightPanes } from './room-right-panes'
import { giveSharedTabToRoom, shareTabWithAllRooms } from './shared-tab-actions'
import { shareDropIntent, type ShareDropTarget } from './shared-tabs-model'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** dnd-kit data on a room pane's shared section icon (RoomSharedHead). */
export type RoomSharedSectionDropData = {
  kind: 'room-shared-section'
  worktreeId: string
  groupId: string
}

export function isRoomSharedSectionDrop(value: unknown): value is RoomSharedSectionDropData {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: unknown }).kind === 'room-shared-section'
  )
}

/** Where a drag over a room right-side pane's strip would land, for the share rule; null elsewhere. */
export function roomShareDropTarget(
  worktreeId: string,
  rightPanes: readonly string[],
  over: unknown
): ShareDropTarget {
  if (isRoomSharedSectionDrop(over)) {
    return over.worktreeId === worktreeId && rightPanes.includes(over.groupId)
      ? { kind: 'section' }
      : null
  }
  if (isTabDragData(over) && over.worktreeId === worktreeId && rightPanes.includes(over.groupId)) {
    const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
    return { kind: 'tab', shared: isSharedTab(owners, over.unifiedTabId) }
  }
  return null
}

/**
 * Forca fork: a tab dropped in the room pane's strip. Into the shared section, it is shared with
 * every room; a shared tab dropped among the room's own tabs goes to this room. Each says so with
 * an Undo toast. The reorder itself is upstream's, as for any drop.
 */
export function applyRoomShareDrop(event: DragEndEvent, worktreeId: string): void {
  // Optional: a drag end can come without an active item (a test's bare event, an aborted drag).
  const active = event.active?.data.current
  const view = currentChatRoomView(worktreeId)
  if (!view || !isTabDragData(active) || active.worktreeId !== worktreeId) {
    return
  }
  const rightPanes = roomRightPanes(useAppStore.getState().layoutByWorktree[worktreeId], view)
  if (!rightPanes.includes(active.groupId)) {
    return
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const intent = shareDropIntent(
    isSharedTab(owners, active.unifiedTabId),
    roomShareDropTarget(worktreeId, rightPanes, event.over?.data.current)
  )
  if (intent === 'share') {
    shareTabWithAllRooms(worktreeId, active.unifiedTabId)
  } else if (intent === 'give') {
    giveSharedTabToRoom(worktreeId, active.unifiedTabId)
  }
}
