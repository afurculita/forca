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
import { newChatRoomTab } from './chat-room-new-tab'
import { closeTabWithSharedToast } from './shared-tab-close'
import { useTabRunning } from './chat-room-status'
import { KIND_ICONS } from './ChatTabChip'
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

// Each level steps in this far; the first sits under the chat's own row.
const INDENT_PX = 12
const FIRST_INDENT_PX = 12

/** Where a row at this depth starts, for its text and for the "N more" row of its level. */
export function roomTreeIndent(depth: number): number {
  return FIRST_INDENT_PX + depth * INDENT_PX
}

/** The thin lines that join a row to the rows above it, one per level. */
function TreeGuides({ depth }: { depth: number }): React.JSX.Element | null {
  if (depth === 0) {
    return null
  }
  return (
    <>
      {Array.from({ length: depth }, (_, level) => (
        <span
          key={level}
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-px bg-border"
          style={{ insetInlineStart: roomTreeIndent(level) + 6 }}
        />
      ))}
    </>
  )
}

/** One view in a room's sidebar tree: icon, title, marks, and on hover +, ⇱, ✕ and "…". */
export function ChatRoomTreeRow({
  tab,
  title,
  fullTitle,
  depth,
  foldedCount,
  isNew,
  selected,
  room,
  onSelect,
  onMoveOut
}: {
  tab: Tab
  title: string
  /** The tab's own title, on hover when `title` is its AI name. */
  fullTitle?: string
  depth: number
  /** Views folded inside this one ("+3"). */
  foldedCount: number
  isNew: boolean
  selected: boolean
  /** In a room, + opens a page or terminal from this view. */
  room: boolean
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
  // A new page or terminal lands on the room's right side, under the view showing there.
  const openFrom = (kind: 'browser' | 'terminal'): void => {
    onSelect()
    newChatRoomTab(tab.worktreeId, kind)
  }
  return (
    <div
      className="group relative flex min-w-0 items-center"
      onContextMenu={(event) => setMenuAt(menuAtPointer(event))}
    >
      <TreeGuides depth={depth} />
      <button
        type="button"
        data-chat-room-tree-row={tab.id}
        data-chat-room-tree-depth={depth}
        aria-current={selected ? 'true' : undefined}
        data-forca-active-glass={selected}
        onClick={onSelect}
        className={cn(ROOM_TREE_ROW, rowEndPadding(room, Boolean(onMoveOut), sound !== null))}
        style={{ paddingInlineStart: roomTreeIndent(depth) }}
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
        {foldedCount > 0 ? (
          <span
            data-chat-room-tree-folded={foldedCount}
            title={t('fleet.chatRooms.tree.folded', '{{n}} more inside', { n: foldedCount })}
            className="shrink-0 text-[10.5px] text-muted-foreground/80 group-hover:hidden"
          >
            +{foldedCount}
          </span>
        ) : null}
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
        {tab.contentType === 'browser' ? <PageSoundButton browserTabId={tab.entityId} /> : null}
        {room && startBox ? (
          <button
            type="button"
            data-chat-room-tree-add={tab.id}
            aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
            onClick={() => {
              onSelect()
              openStartBox(tab.id)
            }}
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
              <DropdownMenuItem onSelect={() => openFrom('browser')}>
                <Globe className="size-3.5" />
                {t('fleet.chatRooms.newPage', 'New page')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openFrom('terminal')}>
                <SquareTerminal className="size-3.5" />
                {t('fleet.chatRooms.newTerminal', 'New terminal')}
              </DropdownMenuItem>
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
        <TabRowMenu
          worktreeId={tab.worktreeId}
          tabId={tab.id}
          inChat
          at={menuAt}
          onAtChange={setMenuAt}
        />
      </div>
    </div>
  )
}
