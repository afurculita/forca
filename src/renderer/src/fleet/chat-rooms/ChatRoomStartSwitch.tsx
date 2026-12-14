import { Check, ChevronDown, LayoutPanelLeft, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { NativeChatComposerControl } from '@/components/native-chat/composer/controls/NativeChatComposerToolbar'
import { useTranslate } from '@/i18n/use-translate'
import { setChatRoomMode } from './chat-room-actions'
import { isFreshChatTab, type ChatRunMode } from './chat-room-start-model'
import { useChatRoomStart } from './chat-room-start-store'
import { useIsChatRoom } from './chat-room-store'
import { useChatOfTab, useChatTabRef } from './use-chat-tab-ref'

/**
 * Prompt-box seam: the Chat/Room switch beside the model picker. Pinned (no priority), so it never
 * folds into the "more" menu; it draws nothing once the chat has a message.
 */
export function chatRoomStartControls(): NativeChatComposerControl[] {
  return [{ id: 'fleet-chat-room-start', content: <ChatRoomStartSwitch /> }]
}

/**
 * "Chat ▾" or "Room ▾": how this chat runs, picked before its first message. Picking Room lays the
 * room out at once. After the first message the chat menu has "Open as a room" and the room's ⋯
 * menu has "Turn back into a chat".
 */
function ChatRoomStartSwitch(): React.JSX.Element | null {
  const t = useTranslate()
  const { chatTab, probe } = useChatTabRef()
  const { chat, createdAt } = useChatOfTab(chatTab)
  const started = useChatRoomStart((s) => chat !== null && s.started[chat] === true)
  const pickedDefault = useChatRoomStart((s) => (s.runDefault?.picked ? s.runDefault.mode : null))
  const pickRunDefault = useChatRoomStart((s) => s.pickRunDefault)
  const isRoom = useIsChatRoom(chat)
  if (!chatTab) {
    return <span ref={probe} hidden />
  }
  if (!chat || started || !isFreshChatTab(createdAt, performance.timeOrigin)) {
    return null
  }
  const mode: ChatRunMode = isRoom ? 'room' : 'chat'
  const names: Record<ChatRunMode, string> = {
    chat: t('fleet.chatRooms.start.chat', 'Chat'),
    room: t('fleet.chatRooms.start.room', 'Room')
  }
  const Icon = isRoom ? LayoutPanelLeft : MessageSquare
  // Until the person picks, the built-in default can change under them; a pick keeps it.
  const isDefault = pickedDefault === mode
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-chat-room-start={mode}
          aria-label={t('fleet.chatRooms.start.label', 'Start as: {{mode}}', { mode: names[mode] })}
          className="min-w-0 shrink"
        >
          <Icon className="size-3.5 shrink-0" aria-hidden />
          <span data-composer-label className="truncate">
            {names[mode]}
          </span>
          <ChevronDown className="size-3" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="top"
        collisionPadding={8}
        className="w-72 max-w-(--radix-dropdown-menu-content-available-width)"
        data-chat-room-start-menu=""
      >
        <DropdownMenuRadioGroup
          aria-label={t('fleet.chatRooms.start.title', 'Start this chat as')}
          value={mode}
          onValueChange={(value) => setChatRoomMode(chat, value === 'room')}
        >
          <DropdownMenuRadioItem value="chat">
            <div className="min-w-0 py-0.5">
              <span className="flex min-w-0 items-center gap-1.5">
                <MessageSquare className="size-3.5 shrink-0" aria-hidden />
                {names.chat}
              </span>
              <div className="text-xs font-normal text-muted-foreground">
                {t(
                  'fleet.chatRooms.start.chatHint',
                  'Just the chat. The tabs it opens show as chips at the end.'
                )}
              </div>
            </div>
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="room">
            <div className="min-w-0 py-0.5">
              <span className="flex min-w-0 items-center gap-1.5">
                <LayoutPanelLeft className="size-3.5 shrink-0" aria-hidden />
                {names.room}
              </span>
              <div className="text-xs font-normal text-muted-foreground">
                {t(
                  'fleet.chatRooms.start.roomHint',
                  'The chat on the left, the tabs it opens on the right.'
                )}
              </div>
            </div>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isDefault}
          onSelect={() => pickRunDefault(mode)}
          data-chat-room-start-default=""
        >
          {isDefault ? <Check aria-hidden /> : <span aria-hidden className="size-4" />}
          {isDefault
            ? t('fleet.chatRooms.start.isDefault', 'Your default for new chats')
            : t('fleet.chatRooms.start.makeDefault', 'Make this my default')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
