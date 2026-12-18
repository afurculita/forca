import { Columns2, Plus, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { liveTabTitle } from '../chat-rooms/chat-chips-model'
import { useTabRunning } from '../chat-rooms/chat-room-status'
import { KIND_ICONS } from '../chat-rooms/ChatTabChip'
import type { RoomViewHeadSpace } from '../chat-rooms/RoomViewHead'
import { closeTabWithSharedToast } from '../chat-rooms/shared-tab-close'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { openStartBox, useStartBox } from '../start-box/start-box-store'
import { TabChatStripButton } from '../tab-chat/TabChatStripButton'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

const ICON_BUTTON =
  'grid size-5 shrink-0 place-items-center rounded text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

/**
 * Forca fork (fleet/plans/no-tab-strip.md, head B "quiet head"): in place of the tab strip, a slim
 * muted row with the pane's view. Its buttons (+, split, ✦ Ask, ✕) show on hover. A focused pane
 * among several gets a thin line under its head. Tabs are switched from the sidebar.
 */
export function PaneHead({
  worktreeId,
  groupId,
  isFocused,
  space
}: {
  worktreeId: string
  groupId: string
  isFocused: boolean
  space: RoomViewHeadSpace
}): React.JSX.Element {
  const t = useTranslate()
  const activeTabId = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
  const split = useAppStoreKey(
    'groupsByWorktree',
    (groups) => (groups[worktreeId]?.length ?? 0) > 1
  )
  const tab = useAppStoreKey(
    'unifiedTabsByWorktree',
    (all) => all[worktreeId]?.find((entry) => entry.id === activeTabId) ?? null
  )
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const sidebarOpen = useAppStoreKey('sidebarOpen')
  const rightSidebarOpen = useAppStoreKey('rightSidebarOpen')
  const startBox = useStartBox((state) => state.anchor !== null)
  const reserveRight =
    space.reservedRightWidth !== undefined
      ? space.reservedRightWidth
      : space.reserveClosedExplorerToggleSpace && !rightSidebarOpen
        ? 'calc(40px + var(--window-controls-width, 0px))'
        : null
  const focusLine = split && isFocused
  return (
    <div
      data-pane-head={groupId}
      data-worktree-id={worktreeId}
      data-pane-head-focused={focusLine ? '' : undefined}
      className={cn(
        'group/pane-head relative flex shrink-0 items-center gap-1.5 ps-2.5 pe-1 text-xs',
        space.isTopEdge ? 'h-(--app-header-height)' : 'h-6.5',
        focusLine ? 'text-foreground' : 'text-muted-foreground'
      )}
    >
      {space.reserveCollapsedSidebarHeaderSpace && !sidebarOpen ? (
        <CollapsedSidebarHeaderSpacer />
      ) : null}
      {tab ? <HeadTitle tab={tab} pages={pages} /> : null}
      {/* Upstream marks window-drag areas this way; the buttons around it stay clickable. */}
      <div
        className="h-full min-w-4 flex-1"
        data-terminal-focus-release-surface={space.isTopEdge ? 'true' : undefined}
      />
      <div
        data-pane-head-buttons=""
        className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/pane-head:opacity-100 focus-within:opacity-100"
      >
        {startBox ? (
          <HeadButton
            data-pane-head-add=""
            label={t('fleet.noTabStrip.add', 'Open something here')}
            onClick={() => openStartBox(activeTabId)}
          >
            <Plus className="size-3.5" />
          </HeadButton>
        ) : null}
        <HeadButton
          data-pane-head-split=""
          label={t('fleet.noTabStrip.split', 'Split right')}
          onClick={() =>
            useAppStore.getState().createEmptySplitGroup(worktreeId, groupId, 'right', {
              activate: true,
              landing: true
            })
          }
        >
          <Columns2 className="size-3.5" />
        </HeadButton>
        <TabChatStripButton worktreeId={worktreeId} groupId={groupId} />
        {tab ? (
          <HeadButton
            data-pane-head-close={tab.id}
            label={t('fleet.noTabStrip.close', 'Close (⌘W)')}
            onClick={() => closeTabWithSharedToast(worktreeId, tab.id)}
          >
            <X className="size-3.5" />
          </HeadButton>
        ) : null}
      </div>
      {reserveRight !== null ? (
        <div
          className="shrink-0"
          style={{ width: reserveRight, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        />
      ) : null}
      {focusLine ? (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-callout-note" />
      ) : null}
    </div>
  )
}

function HeadTitle({
  tab,
  pages
}: {
  tab: Tab
  pages: Parameters<typeof liveTabTitle>[1]
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  return (
    <span data-pane-head-title={tab.id} className="flex min-w-0 items-center gap-1.5">
      <TabIcon
        worktreeId={tab.worktreeId}
        contentType={tab.contentType}
        entityId={tab.entityId}
        fallback={KIND_ICONS[tab.contentType]}
        className="size-3.5 shrink-0"
      />
      <span className="min-w-0 truncate">{liveTabTitle(tab, pages)}</span>
      {running ? (
        <span
          aria-label={t('fleet.chatRooms.running', 'Still running')}
          className="size-1.5 shrink-0 rounded-full bg-primary"
        />
      ) : null}
    </span>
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
