import { Globe, Plus, SquareTerminal } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { newChatRoomTab, roomAsk } from './chat-room-new-tab'
import { RoomEmulatorMenuItem } from './RoomEmulatorMenuItem'
import { openRoomEmulator } from './room-emulator'
import { openStartBox, useStartBox } from '../start-box/start-box-store'
import { RoomPaneButtons } from './RoomPaneButtons'
import { useChatRoomView, useChatSideTabIds, useRoomRightPanes } from './use-chat-room-view'
import type { ChatRoomView } from './chat-room-model'

const ICON_BUTTON =
  'grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

/**
 * Strip-actions seam: the room's buttons at the end of each right-side pane's tab row
 * (fleet/plans/simple-screens.md, "Inside a room"). Draws nothing in other panes. (No all-tabs
 * grid since rooms-simplify.md step 7: the sidebar is the list.)
 */
export function ChatRoomStripButtons({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element | null {
  const view = useChatRoomView(worktreeId)
  const rightPanes = useRoomRightPanes(worktreeId, view)
  if (!view || !rightPanes.includes(groupId)) {
    return null
  }
  return <RoomStripButtons view={view} groupId={groupId} />
}

function RoomStripButtons({ view, groupId }: { view: ChatRoomView; groupId: string }) {
  const { worktreeId } = view
  const activeTabId = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
  // The pane's active tab may be another chat's, kept in the pane but left out of the tab row.
  const shownIds = useChatSideTabIds(worktreeId, { ...view, room: true }, groupId)
  return (
    <span data-room-strip-buttons={groupId} className="flex shrink-0 items-center gap-0.5">
      <OpenFromMenu
        view={view}
        groupId={groupId}
        viewTabId={activeTabId && shownIds.includes(activeTabId) ? activeTabId : null}
      />
      <RoomPaneButtons
        view={view}
        groupId={groupId}
        tabId={activeTabId && shownIds.includes(activeTabId) ? activeTabId : null}
      />
    </span>
  )
}

/** + : a new page or terminal in this pane, a new tab at the end of its row. */
function OpenFromMenu({
  view,
  groupId,
  viewTabId
}: {
  view: ChatRoomView
  groupId: string
  viewTabId: string | null
}) {
  const t = useTranslate()
  // While the sidebar Start box is on screen, + aims it at this view instead of a menu of its own.
  const startBox = useStartBox((state) => state.anchor !== null)
  if (startBox) {
    return (
      <button
        type="button"
        data-room-view-add=""
        aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
        className={ICON_BUTTON}
        // Aimed at this part, under the view on screen in it.
        onClick={(event) => openStartBox(viewTabId, event.currentTarget, groupId)}
      >
        <Plus className="size-3.5" />
      </button>
    )
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-room-view-add=""
          aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
          className={ICON_BUTTON}
        >
          <Plus className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuItem onSelect={() => newChatRoomTab(roomAsk(view, groupId), 'browser')}>
          <Globe className="size-3.5" />
          {t('fleet.chatRooms.newPage', 'New page')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => newChatRoomTab(roomAsk(view, groupId), 'terminal')}>
          <SquareTerminal className="size-3.5" />
          {t('fleet.chatRooms.newTerminal', 'New terminal')}
        </DropdownMenuItem>
        <RoomEmulatorMenuItem onSelect={() => openRoomEmulator(roomAsk(view, groupId))} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
