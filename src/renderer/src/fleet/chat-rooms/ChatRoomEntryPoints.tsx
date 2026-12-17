import { useContext } from 'react'
import { LayoutPanelLeft, MessageSquare } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { NativeChatViewTabContext } from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import { setChatRoomMode } from './chat-room-actions'
import { useIsChatRoom } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import { findOwnTab } from './workspace-tabs'
import type { ChatChip } from './chat-chips-model'
import { shouldOfferRoom } from './chat-room-start-model'
import { useChatRoomStart } from './chat-room-start-store'

function MakeRoomButton({ chat }: { chat: ChatKey }): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      data-chat-room-open=""
      onClick={() => setChatRoomMode(chat, true)}
      className={cn(
        'flex h-6 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground',
        ROOM_FOCUS_RING
      )}
    >
      <LayoutPanelLeft aria-hidden className="size-3.5" />
      {t('fleet.chatRooms.makeRoom', 'Make it a room')}
    </button>
  )
}

function MakeRoomLink({
  chat,
  openCount
}: {
  chat: ChatKey
  openCount: number
}): React.JSX.Element | null {
  const offer = useChatRoomStart((s) => s.offer)
  // Worth it from 2 open tabs; at 3 the offer above the prompt box asks the same, so this waits.
  const offered = shouldOfferRoom({ isRoom: false, openTabCount: openCount, offer, chat })
  return openCount >= 2 && !offered ? <MakeRoomButton chat={chat} /> : null
}

/** The chip list's trailing action: "Make it a room" moves every open tab into a room. */
export function makeRoomTrailing(chat: ChatKey, chips: readonly ChatChip[]): React.ReactNode {
  return <MakeRoomLink chat={chat} openCount={chips.filter((chip) => chip.open).length} />
}

/**
 * Chat menu seam: "Make it a room" or "Make it a chat" in a native chat's menu. A chat
 * drawn over a terminal has no tab context here; in a room its header's ⋯ menu covers it.
 */
export function ChatRoomMenuItem({ tabId }: { tabId?: string }): React.JSX.Element | null {
  const t = useTranslate()
  const viewTab = useContext(NativeChatViewTabContext)
  const id = tabId ?? viewTab?.tabId
  const chat = useAppStoreKey('unifiedTabsByWorktree', (byWorktree) => {
    const found = findOwnTab(byWorktree, (entry) => entry.id === id)
    return found ? chatKeyForTab(found.tab) : null
  })
  const isRoom = useIsChatRoom(chat)
  if (!chat) {
    return null
  }
  return (
    <DropdownMenuItem onSelect={() => setChatRoomMode(chat, !isRoom)}>
      {isRoom ? <MessageSquare /> : <LayoutPanelLeft />}
      {isRoom
        ? t('fleet.chatRooms.makeChat', 'Make it a chat')
        : t('fleet.chatRooms.makeRoom', 'Make it a room')}
    </DropdownMenuItem>
  )
}
