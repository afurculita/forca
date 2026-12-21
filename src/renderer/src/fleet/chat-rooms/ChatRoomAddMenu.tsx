import { Globe, Plus, SquareTerminal } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { newChatRoomTab, roomAsk } from './chat-room-new-tab'
import type { ChatRoomView } from './chat-room-model'
import { openRoomEmulator } from './room-emulator'
import { RoomEmulatorMenuItem } from './RoomEmulatorMenuItem'

/**
 * The room header's "+": "New page", "New terminal" and "Mobile emulator", each opened on the
 * room's right side. An empty room draws its chat alone, so this is how its first tab opens.
 */
export function ChatRoomAddMenu({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const ask = roomAsk(view)
  const label = t('fleet.chatRooms.room.add', 'Open a page or terminal in this room')
  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size="icon-xs"
              data-chat-room-add={view.chat}
              aria-label={label}
              onClick={(event) => event.stopPropagation()}
            >
              <Plus aria-hidden className="size-3" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {label}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuItem onSelect={() => newChatRoomTab(ask, 'browser')}>
          <Globe className="size-3.5" />
          {t('fleet.chatRooms.newPage', 'New page')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => newChatRoomTab(ask, 'terminal')}>
          <SquareTerminal className="size-3.5" />
          {t('fleet.chatRooms.newTerminal', 'New terminal')}
        </DropdownMenuItem>
        <RoomEmulatorMenuItem onSelect={() => openRoomEmulator(ask)} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
