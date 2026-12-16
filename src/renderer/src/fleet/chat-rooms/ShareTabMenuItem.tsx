import { SquareStack } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { giveSharedTabToRoom, shareTabWithAllRooms } from './shared-tab-actions'
import { shareMenuChoice } from './shared-tabs-model'
import { useIsSharedTab } from './tab-owner-store'
import { useChatRoomView, useRoomRightPanes } from './use-chat-room-view'

/**
 * Forca fork: "Share with all rooms" on a tab in the right pane of the room on screen, and "Give to
 * this room" on a shared one. Renders nothing anywhere else.
 */
export function ShareTabMenuItem({
  worktreeId,
  unifiedTabId
}: {
  worktreeId: string
  unifiedTabId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const rightPanes = useRoomRightPanes(worktreeId, useChatRoomView(worktreeId))
  const tabGroupId = useAppStoreKey(
    'unifiedTabsByWorktree',
    (byWorktree) => byWorktree[worktreeId]?.find((tab) => tab.id === unifiedTabId)?.groupId
  )
  const shared = useIsSharedTab(worktreeId, unifiedTabId)
  // Any pane on the room's right side offers sharing.
  const roomRight = tabGroupId && rightPanes.includes(tabGroupId) ? tabGroupId : null
  const choice = shareMenuChoice({ roomRight, tabGroupId, shared })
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
