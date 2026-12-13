import { useContext } from 'react'
import { LayoutPanelLeft, MessageSquare } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { NativeChatViewTabContext } from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import { setChatRoomMode } from './chat-room-actions'
import { useIsChatRoom } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { ROOM_FOCUS_RING } from './ChatRoomTitleBar'

function OpenAsRoomButton({ chat }: { chat: ChatKey }): React.JSX.Element {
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
      {t('fleet.chatRooms.openAsRoom', 'Open as a room')}
    </button>
  )
}

/** The chip list's trailing action: "Open as a room" moves every open tab into a room. */
export function openAsRoomTrailing(chat: ChatKey): React.ReactNode {
  return <OpenAsRoomButton chat={chat} />
}

/**
 * Chat menu seam: "Open as a room" or "Turn back into a chat" in a native chat's menu. A chat
 * drawn over a terminal has no tab context here; its room bar's ⋯ menu covers it.
 */
export function ChatRoomMenuItem({ tabId }: { tabId?: string }): React.JSX.Element | null {
  const t = useTranslate()
  const viewTab = useContext(NativeChatViewTabContext)
  const id = tabId ?? viewTab?.tabId
  const chat = useAppStore((state) => {
    for (const tabs of Object.values(state.unifiedTabsByWorktree)) {
      const tab = tabs.find((entry) => entry.id === id)
      if (tab) {
        return chatKeyForTab(tab)
      }
    }
    return null
  })
  const isRoom = useIsChatRoom(chat)
  if (!chat) {
    return null
  }
  return (
    <DropdownMenuItem onSelect={() => setChatRoomMode(chat, !isRoom)}>
      {isRoom ? <MessageSquare /> : <LayoutPanelLeft />}
      {isRoom
        ? t('fleet.chatRooms.room.turnBack', 'Turn back into a chat')
        : t('fleet.chatRooms.openAsRoom', 'Open as a room')}
    </DropdownMenuItem>
  )
}
