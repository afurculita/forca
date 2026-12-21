import { SquareStack } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { useTranslate } from '@/i18n/use-translate'
import { giveSharedTabToRoom, shareTabWithAllRooms } from './shared-tab-actions'
import { useShareMenuChoice } from './use-share-choice'

/**
 * Forca fork: a tab row's "Share with all rooms", and "Give to this room" on a shared tab, the
 * same choice its sidebar row offers (ShareRowMenuItem). Renders nothing when neither fits.
 */
export function ShareTabMenuItem({
  worktreeId,
  unifiedTabId
}: {
  worktreeId: string
  unifiedTabId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const choice = useShareMenuChoice(worktreeId, unifiedTabId)
  if (!choice) {
    return null
  }
  return (
    <ContextMenuItem
      onSelect={() =>
        choice === 'share'
          ? shareTabWithAllRooms(worktreeId, unifiedTabId)
          : giveSharedTabToRoom(worktreeId, unifiedTabId)
      }
    >
      <SquareStack className="size-3.5" />
      {choice === 'share'
        ? t('fleet.chatRooms.shared.share', 'Share with all rooms')
        : t('fleet.chatRooms.shared.give', 'Give to this room')}
    </ContextMenuItem>
  )
}
