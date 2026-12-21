import {
  Globe,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Network,
  PanelRightClose,
  Plus,
  SquareTerminal
} from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { newChatRoomTab, roomAsk } from './chat-room-new-tab'
import { RoomEmulatorMenuItem } from './RoomEmulatorMenuItem'
import { openRoomEmulator } from './room-emulator'
import { openStartBox, useStartBox } from '../start-box/start-box-store'
import { useChatRooms } from './chat-room-store'
import { toggleRoomMap } from './room-map-actions'
import { RoomPaneButtons } from './RoomPaneButtons'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView, useChatSideTabIds, useRoomRightPanes } from './use-chat-room-view'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import type { ChatRoomView } from './chat-room-model'

const ICON_BUTTON =
  'grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

/**
 * Strip-actions seam: the room's buttons at the end of each right-side pane's tab row
 * (fleet/plans/simple-screens.md, "Inside a room"). The first pane also gets the all-tabs button
 * with the tab count. Draws nothing in other panes.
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
  const t = useTranslate()
  const { worktreeId } = view
  const sideOnly = useChatRooms((s) => s.sideOnly[worktreeId] ?? null)
  const mapOpen = useChatRooms((s) => s.mapFor === worktreeId)
  const activeTabId = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
  // The pane's active tab may be another chat's, kept in the pane but left out of the tab row.
  const shownIds = useChatSideTabIds(worktreeId, { ...view, room: true }, groupId)
  const filled = sideOnly === 'view'
  return (
    <span data-room-strip-buttons={groupId} className="flex shrink-0 items-center gap-0.5">
      <OpenFromMenu
        view={view}
        groupId={groupId}
        viewTabId={activeTabId && shownIds.includes(activeTabId) ? activeTabId : null}
      />
      {view.right === groupId ? <AllTabsButton view={view} /> : null}
      <RoomPaneButtons
        view={view}
        groupId={groupId}
        tabId={activeTabId && shownIds.includes(activeTabId) ? activeTabId : null}
      />
      <HeadButton
        data-room-view-map={mapOpen ? 'on' : 'off'}
        label={t('fleet.chatRooms.head.map', 'See the whole room as a map (⌃⌘M)')}
        onClick={() => toggleRoomMap(worktreeId)}
      >
        <Network className="size-3.5" />
      </HeadButton>
      <HeadButton
        data-room-view-fill={filled ? 'on' : 'off'}
        label={
          filled
            ? t('fleet.chatRooms.head.unfill', 'Show the chat again')
            : t('fleet.chatRooms.head.fill', 'Fill the room with this view')
        }
        onClick={() => useChatRooms.getState().setSideOnly(worktreeId, filled ? null : 'view')}
      >
        {filled ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
      </HeadButton>
      {filled ? null : (
        <HeadButton
          data-room-view-hide=""
          label={t('fleet.chatRooms.head.hide', 'Hide the view')}
          onClick={() => useChatRooms.getState().setSideOnly(worktreeId, 'chat')}
        >
          <PanelRightClose className="size-3.5" />
        </HeadButton>
      )}
    </span>
  )
}

/** A grid button with the tab count: opens the all-tabs view. Nothing when the room owns no tabs. */
function AllTabsButton({ view }: { view: ChatRoomView }) {
  const t = useTranslate()
  const count = useChatOpenTabIds(view.worktreeId, view.chat).length
  const open = useChatRooms((s) => s.allTabsFor === view.worktreeId)
  if (count === 0) {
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
          onClick={() => useChatRooms.getState().setAllTabsFor(open ? null : view.worktreeId)}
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

function HeadButton({
  label,
  onClick,
  children,
  ...data
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
} & Record<`data-${string}`, string>): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className={ICON_BUTTON}
          {...data}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
