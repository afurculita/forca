import { useAppStore } from '@/store/index'
import { paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { chatSideView } from './chat-room-model'
import { useRoomOwnPanes } from './room-own-panes-store'
import {
  livingChatKeys,
  neighbourRightPane,
  roomHiddenPaneIds,
  roomRightPanes
} from './room-right-panes'

/**
 * Forca fork: closing a pane on a room's right side (when that side is split) moves its tabs to
 * the pane next to it instead of closing them, then closes the empty pane. When it was the room's
 * main right pane, the neighbour takes that role first. False when the pane is not one of them.
 */
export function closeRoomRightPane(worktreeId: string, groupId: string): boolean {
  const panes = useChatRooms.getState().panes[worktreeId]
  const state = useAppStore.getState()
  if (!panes) {
    return false
  }
  const layout = state.layoutByWorktree[worktreeId]
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  // Only panes the room on screen shows: other rooms' own splits are not next to it.
  const hidden = view
    ? roomHiddenPaneIds({
        layout,
        view,
        byRoom: useRoomOwnPanes.getState().byRoom,
        living: livingChatKeys(state.unifiedTabsByWorktree[worktreeId] ?? []),
        bottom: undefined
      })
    : []
  const neighbour = neighbourRightPane(
    roomRightPanes(layout, panes).filter((id) => id === groupId || !hidden.includes(id)),
    groupId
  )
  if (!neighbour) {
    return false
  }
  if (panes.right === groupId) {
    useChatRooms.getState().setPanes(worktreeId, { left: panes.left, right: neighbour })
    // The main right pane is every room's.
    useRoomOwnPanes.getState().release([neighbour])
  }
  const groups = state.groupsByWorktree[worktreeId] ?? []
  // A kind the neighbour refuses stays, and closeEmptyGroup then keeps the pane for it.
  const moves = (state.unifiedTabsByWorktree[worktreeId] ?? [])
    .filter(
      (tab) =>
        tab.groupId === groupId &&
        paneTakesKind(groups, neighbour, paneTabKindOf(tab.contentType, tab.viewMode))
    )
    .map((tab) => ({ tabId: tab.id, groupId: neighbour }))
  moveTabsToGroup(worktreeId, moves, () => {
    useAppStore.getState().closeEmptyGroup(worktreeId, groupId)
  })
  return true
}
