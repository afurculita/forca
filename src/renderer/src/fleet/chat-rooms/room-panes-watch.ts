import type { AppState } from '@/store/types'
import { chatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { neighbourRightPane, roomRightPanes } from './room-right-panes'

/**
 * Forca fork (fleet/plans/shared-tabs.md, step 7): keeps each room's own splits as the layout
 * changes. A right-side pane that appears belongs to the chat on screen; a pane that closes is
 * forgotten. When the main right pane closes (its last tab dragged out), the pane that took its
 * place becomes the main right pane of every room.
 */
export function trackRoomPanes(
  state: AppState,
  previous: Pick<AppState, 'layoutByWorktree'>
): void {
  if (state.layoutByWorktree === previous.layoutByWorktree) {
    return
  }
  const rooms = useChatRooms.getState()
  const owned = useRoomOwnPanes.getState()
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
      const next = [neighbourRightPane(had, panes.right), ...had].find(
        (id): id is string => !!id && id !== panes.right && live.has(id)
      )
      if (next) {
        rooms.setPanes(worktreeId, { left: panes.left, right: next })
        owned.release([next])
      }
      continue
    }
    const now = roomRightPanes(layout, panes)
    const added = now.filter((id) => id !== panes.right && !had.includes(id))
    const gone = had.filter((id) => !now.includes(id) && !live.has(id))
    const view = added.length > 0 ? chatSideView(state, rooms, worktreeId) : null
    if (view) {
      owned.claim(view.chat, added)
    }
    if (gone.length > 0) {
      owned.release(gone)
    }
  }
}
