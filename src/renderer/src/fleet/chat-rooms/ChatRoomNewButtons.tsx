import { Globe, Smartphone, SquareTerminal } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { newChatRoomTab, roomAsk } from './chat-room-new-tab'
import type { ChatRoomView } from './chat-room-model'
import { openRoomEmulator } from './room-emulator'
import { useRoomEmulatorOn } from './RoomEmulatorMenuItem'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'

/** "New page", "New terminal" and "Mobile emulator" for a room: each opens on its right side. */
export function ChatRoomNewButtons({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const ask = roomAsk(view)
  const emulator = useRoomEmulatorOn()
  const button = cn(
    'flex h-7 items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 text-xs text-muted-foreground hover:border-ring/60 hover:text-foreground',
    ROOM_FOCUS_RING
  )
  return (
    <div className="flex gap-2">
      <button type="button" className={button} onClick={() => newChatRoomTab(ask, 'browser')}>
        <Globe aria-hidden className="size-3.5" />
        {t('fleet.chatRooms.newPage', 'New page')}
      </button>
      <button type="button" className={button} onClick={() => newChatRoomTab(ask, 'terminal')}>
        <SquareTerminal aria-hidden className="size-3.5" />
        {t('fleet.chatRooms.newTerminal', 'New terminal')}
      </button>
      {emulator ? (
        <button type="button" className={button} onClick={() => openRoomEmulator(ask)}>
          <Smartphone aria-hidden className="size-3.5" />
          {t('fleet.chatRooms.newEmulator', 'Mobile emulator')}
        </button>
      ) : null}
    </div>
  )
}
