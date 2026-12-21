import { useAppStore } from '@/store/index'
import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-identity'
import { isFloatingWorkspaceId } from '../../../../shared/workspace/identity/floating-workspace-worktree'
import { isPersonWorkspaceKey } from '../../../../shared/workspace/identity/person-workspace-key'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { currentChatRoomView } from '../chat-rooms/chat-room-actions'
import { roomViewOrder } from '../chat-rooms/room-key-actions'
import { showRoomTab } from '../chat-rooms/room-show'
import { isRoomOnScreen } from '../chat-rooms/screen-state'
import { useSpaces } from '../spaces/spaces-store'
import { readSidebarTabRows, sidebarTabOrder } from './sidebar-tab-order'

/**
 * Whether the tab keys follow the sidebar in this workspace: the panes show heads, not strips
 * (useSidebarOnlyTabs), and no room is on screen (a room steps through its own views).
 */
export function sidebarTabKeysOn(worktreeId: string): boolean {
  const spaces = useSpaces.getState()
  return (
    spaces.on &&
    spaces.sidebarOnlyTabs &&
    isMainWindow() &&
    !isFloatingWorkspaceId(worktreeId) &&
    !isPersonWorkspaceKey(worktreeId) &&
    currentChatRoomView(worktreeId) === null
  )
}

/** The workspace's tab ids in sidebar order; empty when the sidebar draws none of its rows. */
export function sidebarTabIds(worktreeId: string): string[] {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  return sidebarTabOrder(readSidebarTabRows(), tabs)
}

/**
 * Seam for Select tab 1–9 (fleet/plans/no-tab-strip.md, step 4): the tab on the sidebar's row
 * `index`, counting only this workspace's rows. In a room on screen, its own rows (the Shared
 * group, then its tabs pane by pane). A room's tab is shown where it lives (rooms-simplify.md rule
 * 7) and the answer is 'shown'. Null when there is no such row. Undefined when the keys keep
 * upstream's order: the strip is shown, or the sidebar draws no row.
 */
export function sidebarTabNumberTarget(
  index: number,
  worktreeId: string | null
): Tab | 'shown' | null | undefined {
  if (!worktreeId) {
    return undefined
  }
  const state = useAppStore.getState()
  const room = isMainWindow() && isRoomOnScreen(worktreeId) ? currentChatRoomView(worktreeId) : null
  const order = room
    ? roomViewOrder(state, worktreeId, room.chat)
    : sidebarTabKeysOn(worktreeId)
      ? sidebarTabIds(worktreeId)
      : []
  if (order.length === 0) {
    return room ? null : undefined
  }
  const id = order[index]
  const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find((entry) => entry.id === id)
  if (!tab) {
    return null
  }
  return showRoomTab(worktreeId, tab.id) ? 'shown' : tab
}
