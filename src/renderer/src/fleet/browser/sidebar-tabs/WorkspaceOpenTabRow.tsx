import React from 'react'
import { Globe, Plus, SquareTerminal, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { KIND_ICONS } from '../../pane-tab-kinds/PaneAllowedTabsMenu'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { openFromView } from '../../chat-rooms/loose-tree-actions'
import { roomRowDragProps } from '../../chat-rooms/room-row-drag-store'
import { besideOnAltClick } from '../../chat-rooms/outside-splits'
import { cueSplitPartForRow } from '../../chat-rooms/split-part-cue'
import { openStartBox, useStartBox } from '../../start-box/start-box-store'
import { TabRowMenu, TAB_ROW_BUTTON, menuAtPointer, type TabRowMenuAt } from './TabRowMenu'
import { LeftOpenMark } from './LeftOpenMark'
import { FileIcon, PageIcon } from './PageIcon'
import { PageSoundButton } from '../../chat-rooms/RoomPageSound'
import { TabChecksMark, TabUnreadCount } from '../../reading/site-themes/social/MailUnread'
import type { WorkspaceOpenTabRowData } from './WorkspaceOpenTabRows'

/** Indent of a row: what was opened from a view sits one step in (fleet/plans/room-tree.md). */
const INDENT_PX = 12
/**
 * Where a top-level row's icon starts. It leaves room for the glass bar of the tab on screen
 * (active-glass.css), so a row does not move when it comes on screen and every level is the same
 * 12px step, as in a chat's tree (ChatRoomTreeRow).
 */
const FIRST_PX = 11
/** Half the 16px icon: a level's line runs under the middle of its parent's icon. */
const ICON_MIDDLE_PX = 8

function rowStart(depth: number): number {
  return FIRST_PX + depth * INDENT_PX
}

/** The faint lines that join a row to the rows above it, one per level. */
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
          data-forca-open-tab-guide={level}
          className="pointer-events-none absolute inset-y-0 w-px bg-border"
          style={{ insetInlineStart: rowStart(level) + ICON_MIDDLE_PX }}
        />
      ))}
    </>
  )
}

/** One row under Tabs. + opens a page or terminal from it, which then sits under it. */
export function WorkspaceOpenTabRow({
  worktreeId,
  row,
  title,
  depth,
  menuAt,
  onMenuAt
}: {
  worktreeId: string
  row: WorkspaceOpenTabRowData
  title: string
  depth: number
  menuAt: TabRowMenuAt | null
  onMenuAt: (at: TabRowMenuAt | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = KIND_ICONS[row.kind]
  // Forca fork: with the sidebar Start box, + opens it aimed at this view (launcher-sidebar.md).
  const startBox = useStartBox((state) => state.anchor !== null)
  const show = (): void => {
    useAppStore.getState().activateTab(row.tabId, { worktreeId })
    // A part of the split on screen: the split stays and its card gets the cue (step 7).
    cueSplitPartForRow(worktreeId, row.tabId)
  }
  return (
    <div
      // The row drags into a pane (no-tab-strip.md, step 3) or onto a chat's row (FOR-450).
      {...roomRowDragProps({ worktreeId, tabId: row.tabId, shared: false })}
      data-forca-workspace-open-tab={row.tabId}
      data-forca-open-tab-depth={depth}
      data-forca-active-glass={row.shown}
      aria-current={row.shown ? 'page' : undefined}
      role="button"
      tabIndex={0}
      onClick={show}
      // ⌥-click: "Beside", a split of what is on screen and this (simple-screens.md, step 6).
      onClickCapture={(event) => besideOnAltClick(event, worktreeId, row.tabId)}
      onContextMenu={(event) => onMenuAt(menuAtPointer(event))}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          show()
        }
      }}
      style={{ paddingInlineStart: rowStart(depth) }}
      // The tab on screen gets its look from active-glass.css.
      className="group relative flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring"
    >
      {row.pageId ? (
        <PageIcon url={row.url} favicon={row.favicon} loading={row.loading} />
      ) : row.filePath ? (
        <FileIcon filePath={row.filePath} />
      ) : (
        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      )}
      <span className="min-w-0 flex-1 truncate" title={row.label}>
        {title}
      </span>
      <LeftOpenMark lastSeen={row.lastSeen} pageId={row.pageId} />
      {/* Sound bars while the page plays; a click mutes it (media-player.md step 3). */}
      {row.pageId ? <TabChecksMark browserTabId={row.pageId} /> : null}
      {row.pageId ? <TabUnreadCount browserTabId={row.pageId} /> : null}
      {row.pageId ? <PageSoundButton browserTabId={row.pageId} /> : null}
      {/* The row's buttons take no room until hover, so the row's marks sit at its right edge. */}
      <span className="-ms-2 flex w-0 shrink-0 items-center overflow-hidden group-focus-within:ms-0 group-focus-within:w-auto group-hover:ms-0 group-hover:w-auto has-[[data-state=open]]:ms-0 has-[[data-state=open]]:w-auto">
        {startBox ? (
          <button
            type="button"
            data-forca-open-tab-add={row.tabId}
            aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
            onClick={(event) => {
              event.stopPropagation()
              show()
              openStartBox(row.tabId)
            }}
            className={TAB_ROW_BUTTON}
          >
            <Plus className="size-3.5" />
          </button>
        ) : (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-forca-open-tab-add={row.tabId}
                aria-label={t('fleet.chatRooms.tree.openFrom', 'Open something from here')}
                onClick={(event) => event.stopPropagation()}
                className={TAB_ROW_BUTTON}
              >
                <Plus className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-40">
              <DropdownMenuItem onSelect={() => openFromView(worktreeId, row.tabId, 'browser')}>
                <Globe className="size-3.5" />
                {t('fleet.chatRooms.newPage', 'New page')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openFromView(worktreeId, row.tabId, 'terminal')}>
                <SquareTerminal className="size-3.5" />
                {t('fleet.chatRooms.newTerminal', 'New terminal')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <TabRowMenu worktreeId={worktreeId} tabId={row.tabId} at={menuAt} onAtChange={onMenuAt} />
        <button
          type="button"
          aria-label={t('auto.components.tab.bar.SortableTab.95db5f2f7d', 'Close tab')}
          onClick={(event) => {
            event.stopPropagation()
            closeChipTab(worktreeId, row.tabId)
          }}
          className={TAB_ROW_BUTTON}
        >
          <X className="size-3.5" />
        </button>
      </span>
      {/* Last, not first: the icon of the tab on screen is the row's first child (active-glass.css). */}
      <TreeGuides depth={depth} />
    </div>
  )
}
