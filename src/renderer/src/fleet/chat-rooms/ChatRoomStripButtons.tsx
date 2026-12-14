import { LayoutGrid } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useChatRooms } from './chat-room-store'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'

/**
 * Strip-actions seam: in a room's right pane, a grid button with the tab count opens the all-tabs
 * view. Draws nothing in other panes or when the room owns no tabs.
 */
export function ChatRoomStripButtons({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const view = useChatRoomView(worktreeId)
  const isRight = view?.right === groupId
  const count = useChatOpenTabIds(worktreeId, isRight && view ? view.chat : null).length
  const open = useChatRooms((s) => s.allTabsFor === worktreeId)
  if (!isRight || count === 0) {
    return null
  }
  const label = t('fleet.chatRooms.allTabs.open', 'See all tabs in this room')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-chat-room-all-tabs-button=""
          aria-label={label}
          aria-pressed={open}
          onClick={() => useChatRooms.getState().setAllTabsFor(open ? null : worktreeId)}
          className={cn(
            'flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
            open && 'bg-accent text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <LayoutGrid aria-hidden className="size-3.5" />
          {count}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {open ? t('fleet.chatRooms.allTabs.close', 'Close (Esc)') : label}
      </TooltipContent>
    </Tooltip>
  )
}
