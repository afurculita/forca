import { useState } from 'react'
import { Columns2, Ellipsis, Plus, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { cn } from '@/lib/class-names'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { liveTabTitle } from '../chat-rooms/chat-chips-model'
import { useTabRunning } from '../chat-rooms/chat-room-status'
import { KIND_ICONS } from '../chat-rooms/tab-kind-icons'
import { closeChipTab } from '../chat-rooms/chat-chips-actions'
import { isTasksTabEntry } from '../trackers/tasks-tab/tasks-tab-fixed'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { openStartBox, useStartBox } from '../start-box/start-box-store'
import { TabChatStripButton } from '../tab-chat/TabChatStripButton'
import { menuAtPointer, type TabRowMenuAt } from '../browser/sidebar-tabs/TabRowMenu'
import { PaneHeadMenu } from './PaneHeadMenu'
import { roomRowDragProps } from '../chat-rooms/room-row-drag-store'
import { renameTargetFor, usePaneHeadRename } from './use-pane-head-rename'
import { ChildPaneFinish } from '../spaces/ChildPaneFinish'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

const ICON_BUTTON =
  'grid size-5 shrink-0 place-items-center rounded text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

/** Where the head's right-side controls must leave room for window or right-sidebar buttons. */
export type PaneHeadSpace = {
  isTopEdge: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
  reserveClosedExplorerToggleSpace: boolean
  reservedRightWidth?: number
  /** The pane's top row is the window's top row (upstream's `isShellTopStrip`). */
  isShellTopStrip?: boolean
}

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
  space: PaneHeadSpace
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
  const [menuAt, setMenuAt] = useState<TabRowMenuAt | null>(null)
  const title = tab ? liveTabTitle(tab, pages) : ''
  const rename = usePaneHeadRename(tab, title)
  return (
    <div
      data-pane-head={groupId}
      // Upstream code finds a pane's top row by the strip's marks: title bar colour, split handle
      // grab areas, and a terminal pane dropped on it (moves into this pane).
      data-tab-group-strip-id={groupId}
      data-shell-top-strip={space.isShellTopStrip ? '' : undefined}
      data-worktree-id={worktreeId}
      data-pane-head-focused={focusLine ? '' : undefined}
      className={cn(
        'group/pane-head relative flex shrink-0 items-center gap-1.5 ps-2.5 pe-1 text-xs',
        space.isTopEdge ? 'h-(--app-header-height)' : 'h-6.5',
        focusLine ? 'text-foreground' : 'text-muted-foreground'
      )}
      onContextMenu={(event) => setMenuAt(menuAtPointer(event))}
    >
      {space.reserveCollapsedSidebarHeaderSpace && !sidebarOpen ? (
        <CollapsedSidebarHeaderSpacer />
      ) : null}
      {tab ? (
        <HeadTitle
          tab={tab}
          title={title}
          rename={rename}
          canRename={renameTargetFor(tab) !== null}
        />
      ) : null}
      {/* Inside a child workspace: "↖ parent" and its finishing button, always shown. */}
      <ChildPaneFinish worktreeId={worktreeId} groupId={groupId} />
      {/* Upstream marks window-drag areas this way; the buttons around it stay clickable. */}
      <div
        className="h-full min-w-4 flex-1"
        data-terminal-focus-release-surface={space.isTopEdge ? 'true' : undefined}
      />
      <div
        data-pane-head-buttons=""
        className={cn(
          'flex items-center gap-0.5 opacity-0 transition-opacity group-hover/pane-head:opacity-100 focus-within:opacity-100',
          menuAt && 'opacity-100'
        )}
      >
        {startBox ? (
          <HeadButton
            data-pane-head-add=""
            label={t('fleet.noTabStrip.add', 'Open something here')}
            onClick={(event) => openStartBox(activeTabId, event.currentTarget)}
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
        <HeadButton
          data-pane-head-more=""
          label={t('fleet.noTabStrip.more', 'More')}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            setMenuAt(menuAt ? null : { x: box.left, y: box.bottom })
          }}
        >
          <Ellipsis className="size-3.5" />
        </HeadButton>
        {tab && !isTasksTabEntry(pages, tab) ? (
          <HeadButton
            data-pane-head-close={tab.id}
            label={t('fleet.noTabStrip.close', 'Close (⌘W)')}
            onClick={() => closeChipTab(worktreeId, tab.id)}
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
      {menuAt ? (
        <PaneHeadMenu
          worktreeId={worktreeId}
          groupId={groupId}
          tabId={tab?.id ?? null}
          split={split}
          at={menuAt}
          onAtChange={setMenuAt}
          onRename={rename.start}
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
  title,
  rename,
  canRename
}: {
  tab: Tab
  title: string
  rename: ReturnType<typeof usePaneHeadRename>
  canRename: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  return (
    <span
      // Dragged onto another pane or a pane's edge, as a strip tab was (step 3).
      {...(rename.value === null
        ? roomRowDragProps({ worktreeId: tab.worktreeId, tabId: tab.id, shared: false })
        : {})}
      data-pane-head-title={tab.id}
      className="flex min-w-0 items-center gap-1.5"
      onDoubleClick={canRename ? rename.start : undefined}
    >
      <TabIcon
        worktreeId={tab.worktreeId}
        contentType={tab.contentType}
        entityId={tab.entityId}
        fallback={KIND_ICONS[tab.contentType]}
        className="size-3.5 shrink-0"
      />
      {rename.value !== null ? (
        <input
          data-pane-head-rename=""
          aria-label={t('fleet.noTabStrip.rename', 'Tab name')}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- the person just asked to rename
          autoFocus
          value={rename.value}
          onChange={(event) => rename.setValue(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={rename.commit}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (isImeOwnedKeyboardEvent(event)) {
              return
            }
            if (event.key === 'Enter') {
              rename.commit()
            } else if (event.key === 'Escape') {
              rename.cancel()
            }
          }}
          className="h-5 w-48 min-w-0 rounded border border-ring bg-background px-1 text-xs text-foreground outline-none"
        />
      ) : (
        <span className="min-w-0 truncate">{title}</span>
      )}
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
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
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
