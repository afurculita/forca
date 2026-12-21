import { SquareStack } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { giveSharedTabToRoom, shareTabWithAllRooms } from './shared-tab-actions'
import { useShareMenuChoice } from './use-share-choice'

/**
 * Forca fork (fleet/plans/rooms-simplify.md, step 7): in a sidebar row's menu, "Share with all
 * rooms" for any tab, a room's or one from Tabs, and "Give to this room" for a shared one while a
 * room is on screen. Renders nothing otherwise.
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
  const choice = useShareMenuChoice(worktreeId, tabId)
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
