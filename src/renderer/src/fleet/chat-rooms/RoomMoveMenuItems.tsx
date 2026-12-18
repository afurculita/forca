import { useMemo } from 'react'
import { LogOut, MessageSquareShare } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { liveTabTitle } from './chat-chips-model'
import { useChatRooms } from './chat-room-store'
import { moveTabIntoChat, moveTabOutOfRoom } from './room-move'
import { canMoveOutOfRoom, moveToChatChoices } from './room-move-model'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

const ICON = 'size-3.5 shrink-0'
const NO_TABS: never[] = []

/**
 * Forca fork (FOR-450): "Move to chat…" (a list of the workspace's chats) and "Move out of room"
 * on a sidebar tab row's menu. The person's way to change which room a thing is part of.
 */
export function RoomMoveMenuItems({
  worktreeId,
  tabId,
  onDone
}: {
  worktreeId: string
  tabId: string
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId] ?? NO_TABS)
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const rooms = useChatRooms((s) => s.rooms)
  const choices = useMemo(
    () =>
      moveToChatChoices({
        tabs,
        owners,
        rooms: { rooms },
        tabId,
        titleOf: (tab) => liveTabTitle(tab, pages)
      }),
    [tabs, owners, rooms, tabId, pages]
  )
  const canMoveOut = canMoveOutOfRoom(owners, tabId)
  if (choices.length === 0 && !canMoveOut) {
    return null
  }
  return (
    <>
      {choices.length > 0 ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger data-room-move-to-chat-menu>
            <MessageSquareShare className={ICON} />
            {t('fleet.chatRooms.move.toChat', 'Move to chat…')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-[60vh] max-w-72 min-w-44 overflow-y-auto">
            {choices.map((choice) => (
              <DropdownMenuItem
                key={choice.chat}
                data-room-move-to-chat={choice.chat}
                onSelect={() => {
                  moveTabIntoChat(worktreeId, tabId, choice.chat)
                  onDone()
                }}
              >
                <span className="min-w-0 truncate">{choice.title}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
      {canMoveOut ? (
        <DropdownMenuItem
          data-forca-tab-move-out
          onSelect={() => {
            moveTabOutOfRoom(worktreeId, tabId)
            onDone()
          }}
        >
          <LogOut className={ICON} />
          {t('fleet.chatRooms.move.outOfRoom', 'Move out of room')}
        </DropdownMenuItem>
      ) : null}
    </>
  )
}
