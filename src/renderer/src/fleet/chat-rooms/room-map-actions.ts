import { useAppStore } from '@/store/index'
import { currentChatRoomView } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'

/** Opens or closes the Map of the room on screen (⌃⌘M, the header's Map button). */
export function toggleRoomMap(worktreeId: string): void {
  const rooms = useChatRooms.getState()
  rooms.setMapFor(rooms.mapFor === worktreeId ? null : worktreeId)
}

/** ⌃⌘M: false when no room is on screen, so the key reaches the tab instead. */
export function toggleFleetRoomMap(): boolean {
  const worktreeId = useAppStore.getState().activeWorktreeId
  if (!worktreeId || !currentChatRoomView(worktreeId)) {
    return false
  }
  toggleRoomMap(worktreeId)
  return true
}
