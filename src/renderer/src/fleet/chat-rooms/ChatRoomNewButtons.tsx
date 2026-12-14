import { Globe, SquareTerminal } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { newChatRoomTab } from './chat-room-actions'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'

/** "New page" and "New terminal" for a room: the new tab opens on its right side. */
export function ChatRoomNewButtons({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  const t = useTranslate()
  const button = cn(
    'flex h-7 items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 text-xs text-muted-foreground hover:border-ring/60 hover:text-foreground',
    ROOM_FOCUS_RING
  )
  return (
    <div className="flex gap-2">
      <button
        type="button"
        className={button}
        onClick={() => newChatRoomTab(worktreeId, 'browser')}
      >
        <Globe aria-hidden className="size-3.5" />
        {t('fleet.chatRooms.newPage', 'New page')}
      </button>
      <button
        type="button"
        className={button}
        onClick={() => newChatRoomTab(worktreeId, 'terminal')}
      >
        <SquareTerminal aria-hidden className="size-3.5" />
        {t('fleet.chatRooms.newTerminal', 'New terminal')}
      </button>
    </div>
  )
}
