import { PanelBottom, PanelBottomClose, PanelBottomOpen } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { DropdownMenuItem, DropdownMenuShortcut } from '@/components/ui/dropdown-menu'
import type { ChatRoomView } from './chat-room-model'
import { toggleRoomBottomPaneIn } from './room-bottom-pane'
import { useRoomBottomPane } from './room-bottom-pane-store'
import { roomBottomPaneState } from './room-right-panes'

/**
 * Forca fork: the room ⋯ menu's bottom pane item (fleet/plans/shared-tabs.md, step 6). "Add bottom
 * pane" splits the right side down for terminals; after that it hides or shows the pane, as ⌘J does.
 */
export function RoomBottomPaneMenuItem({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const entry = useRoomBottomPane((s) => s.byWorkspace[view.worktreeId])
  const status = useAppStoreKey('layoutByWorktree', (layouts) =>
    roomBottomPaneState(layouts[view.worktreeId], view, entry)
  )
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
