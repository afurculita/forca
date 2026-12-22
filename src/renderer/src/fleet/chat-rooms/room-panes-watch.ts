import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useChatRooms } from './chat-room-store'
import { neighbourRightPane, roomRightPanes } from './room-right-panes'
import { isRootPane, roomRootIds } from './room-root-panes'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

function giveRoomNewRightPane(worktreeId: string, left: string, lost: string): void {
  const rooms = useChatRooms.getState()
  if (rooms.panes[worktreeId]?.right !== lost) {
    return
  }
  const right = useAppStore
    .getState()
    .createEmptySplitGroup(worktreeId, left, 'right', { activate: false })
  if (right) {
    rooms.setPanes(worktreeId, { left, right })
  }
}

/**
 * Forca fork: when the main right pane of a workspace's rooms closes (its last tab closed or
 * dragged out), the part that took its place becomes the main right pane of every room: not a page
 * room's root pane (room-root-model.ts) while another part is there. With no other part, a new
 * empty pane takes its place.
 */
export function trackRoomPanes(
  state: AppState,
  previous: Pick<AppState, 'layoutByWorktree'>
): void {
  if (state.layoutByWorktree === previous.layoutByWorktree) {
    return
  }
  const rooms = useChatRooms.getState()
  for (const [worktreeId, panes] of Object.entries(rooms.panes)) {
    const layout = state.layoutByWorktree[worktreeId]
    const before = previous.layoutByWorktree[worktreeId]
    // Before the workspace's first layout (start, another window's hand-over) nothing is new.
    if (!before || !layout || layout === before) {
      continue
    }
    const had = roomRightPanes(before, panes)
    const live = new Set((state.groupsByWorktree[worktreeId] ?? []).map((group) => group.id))
    if (!live.has(panes.right) && had.includes(panes.right)) {
      const roots = roomRootIds(
        rooms,
        workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links
      )
      const rootPane = (id: string) =>
        isRootPane(
          state.groupsByWorktree[worktreeId]?.find((group) => group.id === id),
          roots
        )
      const left = [neighbourRightPane(had, panes.right), ...had].filter(
        (id): id is string => !!id && id !== panes.right && live.has(id)
      )
      const next = left.find((id) => !rootPane(id)) ?? left[0]
      if (next) {
        rooms.setPanes(worktreeId, { left: panes.left, right: next })
      } else if (live.has(panes.left)) {
        // The room's last tab closed and took its only right pane: a new empty one keeps the room,
        // so the screen does not fall back to tabs outside it.
        queueMicrotask(() => giveRoomNewRightPane(worktreeId, panes.left, panes.right))
      }
    }
  }
}
