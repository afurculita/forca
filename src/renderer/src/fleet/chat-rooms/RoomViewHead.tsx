import { useMemo, useState } from 'react'
import {
  ChevronRight,
  Globe,
  Maximize2,
  Minimize2,
  Network,
  PanelRightClose,
  Plus,
  SquareTerminal,
  X
} from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import { newChatRoomTab } from './chat-room-new-tab'
import type { ChatRoomView } from './chat-room-model'
import { useTabRunning } from './chat-room-status'
import { useChatRooms } from './chat-room-store'
import { ChatRoomStripButtons } from './ChatRoomStripButtons'
import { KIND_ICONS } from './ChatTabChip'
import { roomTabAncestors, roomTree } from './room-tree-model'
import { closeTabWithSharedToast } from './shared-tab-close'
import { toggleRoomMap } from './room-map-actions'
import { RoomPaneButtons } from './RoomPaneButtons'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { useChatSideTabIds } from './use-chat-room-view'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { openStartBox, useStartBox } from '../start-box/start-box-store'

const ICON_BUTTON =
  'grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

// Past this many views above the current one, the middle ones fold into "…".
const MAX_CRUMBS = 3

/** Where the right-side controls must leave room for window or right-sidebar buttons. */
export type RoomViewHeadSpace = {
  isTopEdge: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
  reserveClosedExplorerToggleSpace: boolean
  reservedRightWidth?: number
  /** The pane's top row is the window's top row (upstream's `isShellTopStrip`). */
  isShellTopStrip?: boolean
}

/**
 * Strip seam for a room's right side (fleet/plans/room-tree.md, step 4). In place of the tab strip:
 * the path to the view on screen, its title with ✕, and + to open a page or terminal from it. On
 * the right: all tabs, fill (only the view shows) and hide (only the chat shows). The room's views
 * are reached from the sidebar tree, not from here.
 */
export function RoomViewHead({
  view,
  groupId,
  space
}: {
  view: ChatRoomView
  groupId: string
  space: RoomViewHeadSpace
}): React.JSX.Element {
  const t = useTranslate()
  const { worktreeId } = view
  const activeTabId = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const sideOnly = useChatRooms((s) => s.sideOnly[worktreeId] ?? null)
  const mapOpen = useChatRooms((s) => s.mapFor === worktreeId)
  const sidebarOpen = useAppStoreKey('sidebarOpen')
  const rightSidebarOpen = useAppStoreKey('rightSidebarOpen')
  // The pane's active tab may be another chat's, kept in the pane but covered by
  // "Nothing open yet": only a tab this chat's side shows gets the crumb and its ✕.
  const sideView = useMemo(() => ({ ...view, room: true }), [view])
  const shownIds = useChatSideTabIds(worktreeId, sideView, groupId)
  const tab =
    activeTabId && shownIds.includes(activeTabId)
      ? (tabs?.find((entry) => entry.id === activeTabId) ?? null)
      : null
  const ancestors = useMemo(() => {
    if (!tab || !tabs) {
      return []
    }
    const open = new Set(tabs.map((entry) => entry.id))
    return roomTabAncestors(roomTree(owners, view.chat, open), tab.id) ?? []
  }, [owners, tab, tabs, view.chat])
  const byId = useMemo(() => new Map((tabs ?? []).map((entry) => [entry.id, entry])), [tabs])
  const show = (tabId: string): void => selectChatRoomTab(worktreeId, view.chatTabId, tabId)
  const filled = sideOnly === 'view'
  const reserveRight =
    space.reservedRightWidth !== undefined
      ? space.reservedRightWidth
      : space.reserveClosedExplorerToggleSpace && !rightSidebarOpen
        ? 'calc(40px + var(--window-controls-width, 0px))'
        : null
  return (
    <div
      data-room-view-head={groupId}
      data-worktree-id={worktreeId}
      className={cn(
        'flex shrink-0 items-center gap-1 border-b border-sidebar-border ps-2 pe-1',
        space.isTopEdge ? 'h-(--app-header-height)' : 'h-(--split-tab-strip-height)'
      )}
    >
      {space.reserveCollapsedSidebarHeaderSpace && !sidebarOpen ? (
        <CollapsedSidebarHeaderSpacer />
      ) : null}
      {tab ? (
        <Crumbs ancestors={ancestors} byId={byId} pages={pages} current={tab} onShow={show} />
      ) : null}
      <OpenFromMenu worktreeId={worktreeId} groupId={groupId} viewTabId={activeTabId} />
      {/* Upstream marks window-drag areas this way; the buttons around it stay clickable. */}
      <div
        className="h-full min-w-4 flex-1"
        data-terminal-focus-release-surface={space.isTopEdge ? 'true' : undefined}
      />
      <ChatRoomStripButtons worktreeId={worktreeId} groupId={groupId} />
      <RoomPaneButtons view={view} groupId={groupId} tabId={tab?.id ?? null} />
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
      {reserveRight !== null ? (
        <div
          className="shrink-0"
          style={{ width: reserveRight, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        />
      ) : null}
    </div>
  )
}

/** "parent › … › view ✕": each step shows that view; "…" shows the folded steps. */
function Crumbs({
  ancestors,
  byId,
  pages,
  current,
  onShow
}: {
  ancestors: readonly string[]
  byId: ReadonlyMap<string, Tab>
  pages: Parameters<typeof liveTabTitle>[1]
  current: Tab
  onShow: (tabId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [unfolded, setUnfolded] = useState(false)
  const folds = !unfolded && ancestors.length > MAX_CRUMBS
  const shown: (string | null)[] = folds
    ? [ancestors[0] ?? '', null, ...ancestors.slice(-(MAX_CRUMBS - 1))]
    : [...ancestors]
  const running = useTabRunning(current)
  const Icon = KIND_ICONS[current.contentType]
  return (
    <nav
      aria-label={t('fleet.chatRooms.head.path', 'Where this view came from')}
      className="flex min-w-0 shrink items-center gap-0.5 text-xs text-muted-foreground"
    >
      {shown.map((id, index) => {
        const tab = id ? byId.get(id) : undefined
        return (
          <span key={id ?? `fold-${index}`} className="flex min-w-0 shrink items-center gap-0.5">
            {id === null ? (
              <button
                type="button"
                data-room-view-crumb-fold=""
                className="rounded px-1 hover:bg-accent hover:text-foreground"
                aria-label={t('fleet.chatRooms.head.unfold', 'Show the whole path')}
                onClick={() => setUnfolded(true)}
              >
                …
              </button>
            ) : tab ? (
              <button
                type="button"
                data-room-view-crumb={id}
                className="max-w-36 min-w-0 truncate rounded px-1 hover:bg-accent hover:text-foreground"
                onClick={() => onShow(id)}
              >
                {liveTabTitle(tab, pages)}
              </button>
            ) : null}
            <ChevronRight aria-hidden className="size-3 shrink-0 opacity-60" />
          </span>
        )
      })}
      <span
        data-room-view-current={current.id}
        className="flex min-w-0 items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 text-foreground"
      >
        <TabIcon
          worktreeId={current.worktreeId}
          contentType={current.contentType}
          entityId={current.entityId}
          fallback={Icon}
          className="size-3.5"
        />
        <span className="min-w-0 truncate">{liveTabTitle(current, pages)}</span>
        {running ? (
          <span
            aria-label={t('fleet.chatRooms.running', 'Still running')}
            className="size-1.5 shrink-0 rounded-full bg-primary"
          />
        ) : null}
        <button
          type="button"
          data-room-view-close={current.id}
          aria-label={t('fleet.chatRooms.tree.close', 'Close')}
          className="grid size-4 shrink-0 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          onClick={() => closeTabWithSharedToast(current.worktreeId, current.id)}
        >
          <X className="size-3" />
        </button>
      </span>
    </nav>
  )
}

/** + : a new page or terminal in this pane, under the view showing here. */
function OpenFromMenu({
  worktreeId,
  groupId,
  viewTabId
}: {
  worktreeId: string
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
        onClick={() => openStartBox(viewTabId)}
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
        <DropdownMenuItem onSelect={() => newChatRoomTab(worktreeId, 'browser', groupId)}>
          <Globe className="size-3.5" />
          {t('fleet.chatRooms.newPage', 'New page')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => newChatRoomTab(worktreeId, 'terminal', groupId)}>
          <SquareTerminal className="size-3.5" />
          {t('fleet.chatRooms.newTerminal', 'New terminal')}
        </DropdownMenuItem>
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
