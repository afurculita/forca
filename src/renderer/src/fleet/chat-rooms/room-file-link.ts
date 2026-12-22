import { useAppStore } from '@/store/index'
import { currentChatRoomView } from './chat-room-actions'
import { roomAsk } from './chat-room-new-tab'
import { offerTabHere, roomOfTab, showTab } from './room-show'

// Forca fork (fleet/plans/rooms-simplify.md, rule 3): a file linked in a chat that is already open
// in another room, or in Tabs. Opening it there would only select a tab this room hides, and the
// room watch would switch straight back, so the click would seem to do nothing.

/**
 * Shows the open tab of `filePath` where it lives and offers "Move it here" to the chat's room on
 * screen. False, doing nothing, when the file has no tab or it already belongs to this room.
 */
export function showChatFileWhereItLives(
  worktreeId: string,
  chatTabId: string | undefined,
  filePath: string
): boolean {
  const view = currentChatRoomView(worktreeId)
  if (!chatTabId || view?.chatTabId !== chatTabId) {
    return false
  }
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const tab = tabs.find((entry) => entry.contentType === 'editor' && entry.entityId === filePath)
  if (!tab || roomOfTab(worktreeId, tab.id) === chatTabId) {
    return false
  }
  offerTabHere(roomAsk(view), tab.id)
  return showTab(worktreeId, tab.id)
}
