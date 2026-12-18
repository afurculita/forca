import { Rows2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useChatRooms } from './chat-room-store'
import { showTooBlockFor } from './room-parts'
import { showRoomTabToo } from './room-show-too'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwner } from './tab-owner-store'

/**
 * Forca fork (fleet/plans/simple-screens.md, "Inside a room"): "Show too" in a room row's menu
 * gives that tab its own new part (⌥-click on the row does the same). Shown disabled, with the
 * reason, at three parts or when the tab has a part of its own. Nothing for tabs outside a room.
 */
export function ShowTooRowMenuItem({
  worktreeId,
  tabId,
  onDone
}: {
  worktreeId: string
  tabId: string
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const owner = useChatTabOwner(worktreeId, tabId)
  const chat = owner?.chat ?? null
  const isRoom = useChatRooms((s) => (chat ? s.rooms[chat]?.on === true : false))
  // The menu is drawn when it opens, so this reads the room as it is then.
  const answer = useAppStoreFields(
    ['groupsByWorktree', 'unifiedTabsByWorktree', 'layoutByWorktree'],
    (state) => {
      const chatTabId = chat
        ? ((state.unifiedTabsByWorktree[worktreeId] ?? []).find(
            (tab) => chatKeyForTab(tab) === chat
          )?.id ?? null)
        : null
      const block = chat && chatTabId ? showTooBlockFor(state, worktreeId, chat, tabId) : null
      return `${chatTabId ?? ''}\n${block ?? ''}`
    }
  )
  const [chatTabId, block] = answer.split('\n')
  if (!isRoom || !chatTabId) {
    return null
  }
  const reason =
    block === 'full'
      ? t('fleet.chatRooms.showToo.full', 'A room shows up to three parts')
      : block === 'alone'
        ? t('fleet.chatRooms.showToo.alone', 'It has a part of its own already')
        : null
  return (
    <DropdownMenuItem
      data-room-show-too={tabId}
      disabled={reason !== null}
      onSelect={() => {
        showRoomTabToo(worktreeId, chatTabId, tabId)
        onDone()
      }}
    >
      <Rows2 className="size-3.5" />
      <span className="flex min-w-0 flex-col">
        <span>{t('fleet.chatRooms.showToo.label', 'Show too (⌥-click)')}</span>
        {reason ? (
          <span data-room-show-too-reason className="text-[11px] text-muted-foreground">
            {reason}
          </span>
        ) : null}
      </span>
    </DropdownMenuItem>
  )
}
