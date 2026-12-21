import { useState } from 'react'
import { Globe, Moon, Plus, SquareArrowOutUpRight, SquareTerminal, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { inAskedRoom, newChatRoomTab, type RoomAsk } from './chat-room-new-tab'
import { closeTabWithSharedToast } from './shared-tab-close'
import { useTabRunning } from './chat-room-status'
import { KIND_ICONS } from './tab-kind-icons'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import { useTabAsleep } from '../spaces/use-tab-asleep'
import {
  TAB_ROW_BUTTON,
  TabRowMenu,
  menuAtPointer,
  type TabRowMenuAt
} from '../browser/sidebar-tabs/TabRowMenu'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { LeftOpenMark } from '../browser/sidebar-tabs/LeftOpenMark'
import { tabLastSeen } from '../browser/sidebar-tabs/left-open'
import { openStartBox, useStartBox } from '../start-box/start-box-store'
import { PageSoundButton, usePagesSound } from './RoomPageSound'
import { RoomEmulatorMenuItem } from './RoomEmulatorMenuItem'
import { openRoomEmulator } from './room-emulator'
import { TabChecksMark, TabUnreadCount } from '../reading/site-themes/social/MailUnread'

const NO_PAGES: readonly string[] = []

// Room for the buttons at the row's end: + and ✕ (and ⇱), plus the speaker while a page plays.
function rowEndPadding(room: boolean, moveOut: boolean, sound: boolean): string {
  if (!room) {
    return sound ? 'pe-[4.25rem]' : 'pe-12'
  }
  if (moveOut) {
    return sound ? 'pe-[7rem]' : 'pe-[5.75rem]'
  }
  return sound ? 'pe-[5.5rem]' : 'pe-[4.25rem]'
}

export const ROOM_TREE_ROW = cn(
  'flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
  ROOM_FOCUS_RING
)

// Rows sit one step in under the chat's own row; rows inside a group (Shared) one step more.
export const ROOM_ROW_INDENT = 12
const GROUP_ROW_INDENT = 24

/** One view in a chat's sidebar rows: icon, title, dots, and on hover +, ⇱, ✕ and "…". */
export function ChatRoomTreeRow({
  tab,
  title,
  fullTitle,
  inGroup = false,
  isNew,
  selected,
  room,
  chatTabId,
  onSelect,
  onMoveOut
}: {
  tab: Tab
  title: string
  /** The tab's own title, on hover when `title` is its AI name. */
  fullTitle?: string
  /** A row inside a group (Shared with all rooms) steps in one more. */
  inGroup?: boolean
  isNew: boolean
  selected: boolean
  /** In a room, + opens a page or terminal from this view. */
  room: boolean
  /** The chat whose room this row is in: its "+" opens there, in this row's part. */
  chatTabId: string
  onSelect: () => void
  /** ⇱: moves this view and the views under it into a new room (room-tree step 7). */
  onMoveOut?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  const asleep = useTabAsleep(tab)
  const [menuAt, setMenuAt] = useState<TabRowMenuAt | null>(null)
  const Icon = KIND_ICONS[tab.contentType]
  const sound = usePagesSound(tab.contentType === 'browser' ? [tab.entityId] : NO_PAGES)
  // Forca fork: with the sidebar Start box, + opens it aimed at this view (launcher-sidebar.md).
  const startBox = useStartBox((state) => state.anchor !== null)
  // A new page, terminal or emulator opens in this row's room and part, shown (rooms-simplify.md).
  const ask: RoomAsk = { worktreeId: tab.worktreeId, chatTabId, pane: tab.groupId }
  return (
    <div
      className="group relative flex min-w-0 items-center"
      onContextMenu={(event) => setMenuAt(menuAtPointer(event))}
    >
      <button
        type="button"
        data-chat-room-tree-row={tab.id}
        aria-current={selected ? 'true' : undefined}
        data-forca-active-glass={selected}
        onClick={onSelect}
        className={cn(ROOM_TREE_ROW, rowEndPadding(room, Boolean(onMoveOut), sound !== null))}
        style={{ paddingInlineStart: inGroup ? GROUP_ROW_INDENT : ROOM_ROW_INDENT }}
      >
        <TabIcon
          worktreeId={tab.worktreeId}
          contentType={tab.contentType}
          entityId={tab.entityId}
          fallback={Icon}
          className="size-3.5"
        />
        <span className={cn('min-w-0 flex-1 truncate', asleep && 'opacity-60')} title={fullTitle}>
          {title}
        </span>
        <LeftOpenMark
          lastSeen={tabLastSeen(tab)}
          pageId={tab.contentType === 'browser' ? tab.entityId : null}
        />
        {asleep ? (
          <Moon
            data-chat-room-tree-asleep
            aria-label={t('fleet.spaces.asleep', 'Asleep')}
            className="size-3 shrink-0 opacity-60"
          />
        ) : null}
        {isNew ? (
          <span
            data-chat-room-tree-new
            aria-label={t('fleet.chatRooms.tree.new', 'New since you looked')}
            className="size-1.5 shrink-0 rounded-full bg-activity-bell-dot"
          />
        ) : null}
        {running ? (
          <span
            aria-label={t('fleet.chatRooms.running', 'Still running')}
            className="size-1.5 shrink-0 rounded-full bg-primary"
          />
        ) : null}
      </button>
      <div className="absolute end-0.5 flex items-center">
        {tab.contentType === 'browser' ? <TabChecksMark browserTabId={tab.entityId} /> : null}
        {tab.contentType === 'browser' ? <TabUnreadCount browserTabId={tab.entityId} /> : null}
        {tab.contentType === 'browser' ? <PageSoundButton browserTabId={tab.entityId} /> : null}
        {room && startBox ? (
          <button
            type="button"
            data-chat-room-tree-add={tab.id}
            aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
            onClick={() => inAskedRoom(ask, (pane) => openStartBox(tab.id, null, pane))}
            className={TAB_ROW_BUTTON}
          >
            <Plus className="size-3.5" />
          </button>
        ) : room ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-chat-room-tree-add={tab.id}
                aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
                className={TAB_ROW_BUTTON}
              >
                <Plus className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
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
        ) : null}
        {onMoveOut ? (
          <button
            type="button"
            data-chat-room-tree-move-out={tab.id}
            aria-label={t('fleet.chatRooms.tree.moveOut', 'Move this branch into a new room')}
            title={t('fleet.chatRooms.tree.moveOut', 'Move this branch into a new room')}
            onClick={onMoveOut}
            className={TAB_ROW_BUTTON}
          >
            <SquareArrowOutUpRight className="size-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          data-chat-room-tree-close={tab.id}
          aria-label={t('fleet.chatRooms.tree.close', 'Close')}
          onClick={() => closeTabWithSharedToast(tab.worktreeId, tab.id)}
          className={TAB_ROW_BUTTON}
        >
          <X className="size-3.5" />
        </button>
        <TabRowMenu worktreeId={tab.worktreeId} tabId={tab.id} at={menuAt} onAtChange={setMenuAt} />
      </div>
    </div>
  )
}
