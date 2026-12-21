import { PanelBottom, PanelBottomClose, PanelBottomOpen } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { DropdownMenuItem, DropdownMenuShortcut } from '@/components/ui/dropdown-menu'
import type { ChatRoomView } from './chat-room-model'
import { toggleRoomBottomPaneIn, useRoomBottomPaneState } from './room-bottom-pane'

/**
 * Forca fork: the room ⋯ menu's bottom pane item. "Add bottom pane" makes a part below with a
 * terminal; after that it hides or shows the room's lower parts, as ⌘J does.
 */
export function RoomBottomPaneMenuItem({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const status = useRoomBottomPaneState(view)
  const shortcut = useOptionalShortcutLabel('fleet.roomBottomPane')
  const Icon =
    status === 'none' ? PanelBottom : status === 'folded' ? PanelBottomOpen : PanelBottomClose
  const label =
    status === 'none'
      ? t('fleet.chatRooms.room.addBottomPane', 'Add bottom pane')
      : status === 'folded'
        ? t('fleet.chatRooms.room.showBottomPane', 'Show bottom pane')
        : t('fleet.chatRooms.room.hideBottomPane', 'Hide bottom pane')
  return (
    <DropdownMenuItem
      data-room-bottom-pane-item={status}
      onSelect={() => toggleRoomBottomPaneIn(view.worktreeId)}
    >
      <Icon />
      {label}
      {shortcut ? <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut> : null}
    </DropdownMenuItem>
  )
}
