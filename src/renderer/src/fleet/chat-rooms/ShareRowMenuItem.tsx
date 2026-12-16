import { SquareStack } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useChatRooms } from './chat-room-store'
import { giveSharedTabToRoom, shareTabWithAllRooms } from './shared-tab-actions'
import { useChatTabOwner, useIsSharedTab } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'

/**
 * Forca fork (fleet/plans/room-tree.md, step 4): in a sidebar row's menu, "Share with all rooms"
 * for a room's own tab, and "Give to this room" for a shared one while a room is on screen. The
 * tab strip's menu offered these before rooms lost their strip. Renders nothing otherwise.
 */
export function ShareRowMenuItem({
  worktreeId,
  tabId,
  onDone
}: {
  worktreeId: string
  tabId: string
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const shared = useIsSharedTab(worktreeId, tabId)
  const owner = useChatTabOwner(worktreeId, tabId)
  const ownerIsRoom = useChatRooms((s) => (owner ? s.rooms[owner.chat]?.on === true : false))
  const roomOnScreen = useChatRoomView(worktreeId) !== null
  const choice = shared ? (roomOnScreen ? 'give' : null) : ownerIsRoom ? 'share' : null
  if (!choice) {
    return null
  }
  return (
    <DropdownMenuItem
      data-room-share-item={choice}
      onSelect={() => {
        if (choice === 'share') {
          shareTabWithAllRooms(worktreeId, tabId)
        } else {
          giveSharedTabToRoom(worktreeId, tabId)
        }
        onDone()
      }}
    >
      <SquareStack className="size-3.5" />
      {choice === 'share'
        ? t('fleet.chatRooms.shared.share', 'Share with all rooms')
        : t('fleet.chatRooms.shared.give', 'Give to this room')}
    </DropdownMenuItem>
  )
}
