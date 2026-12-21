import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { closeChipTab } from './chat-chips-actions'
import { freshToast } from './fresh-toast'
import { setChatRoomMode } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { moveLooseTabsOutOfRoom } from './room-move'
import { roomRootOf } from './room-root'
import { chatOpenTabIds, workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** The chat of the page room whose parent this tab is, or null. */
function roomOfRoot(worktreeId: string, tabId: string): ChatKey | null {
  const owner = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId]
  return owner && roomRootOf(worktreeId, owner.chat) === tabId ? owner.chat : null
}

/** Whether a tab is a page room's parent, so closing it asks first. */
export function isRoomRootTab(worktreeId: string, tabId: string): boolean {
  return roomOfRoot(worktreeId, tabId) !== null
}

/** The room ends: its parent closes, then its other tabs close or move to Tabs. Its chat stays. */
function endRoom(worktreeId: string, chat: ChatKey, close: () => void, keepTabs: boolean): void {
  const owners = useChatTabOwners.getState()
  const rootId = roomRootOf(worktreeId, chat)
  const others = chatOpenTabIds(workspaceOwners(owners.byWorkspace, worktreeId), chat).filter(
    (id) => id !== rootId
  )
  const rooms = useChatRooms.getState()
  rooms.setRoot(chat, null)
  rooms.setFloating(chat, false)
  close()
  if (keepTabs) {
    others.forEach((id) => owners.release(worktreeId, id))
  } else {
    others.forEach((id) => closeChipTab(worktreeId, id))
  }
  setChatRoomMode(chat, false)
  if (keepTabs) {
    // Tabs with no room leave the room's panes, so each shows alone from Tabs.
    moveLooseTabsOutOfRoom(worktreeId)
  }
}

/**
 * Forca fork (rooms-simplify.md step 6b): closing a page room's parent ends the room, so the person
 * picks; no other tab silently takes the parent's place. "Close the room" closes its tabs too;
 * "Keep its tabs in Tabs" moves them there. Either way the chat stays, as a plain chat. Closing
 * the toast keeps everything open. True when it asked; false for any other tab.
 */
export function askBeforeClosingRoomRoot(
  worktreeId: string,
  tabId: string,
  close: () => void
): boolean {
  const chat = roomOfRoot(worktreeId, tabId)
  if (!chat) {
    return false
  }
  freshToast('room-root-close', () =>
    toast.message(translate('fleet.chatRooms.root.closeAsk', 'This is the room’s parent'), {
      description: translate(
        'fleet.chatRooms.root.closeAskBody',
        'Closing it ends the room. Its chat stays.'
      ),
      duration: 10_000,
      action: {
        label: translate('fleet.chatRooms.root.closeRoom', 'Close the room'),
        onClick: () => endRoom(worktreeId, chat, close, false)
      },
      cancel: {
        label: translate('fleet.chatRooms.root.keepTabs', 'Keep its tabs in Tabs'),
        onClick: () => endRoom(worktreeId, chat, close, true)
      }
    })
  )
  return true
}
