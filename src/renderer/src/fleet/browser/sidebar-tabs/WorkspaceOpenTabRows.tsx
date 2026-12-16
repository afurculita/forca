import React from 'react'
import { X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { SpaceId } from '../../spaces/spaces-model'
import { spaceOfWorktree } from '../../spaces/space-data'
import { KIND_ICONS } from '../../pane-tab-kinds/PaneAllowedTabsMenu'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { useChatRooms } from '../../chat-rooms/chat-room-store'
import { workspaceOwners } from '../../chat-rooms/tab-owner-model'
import { liveTabTitle } from '../../chat-rooms/chat-chips-model'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { TabRowMenu, TAB_ROW_BUTTON, menuAtPointer, type TabRowMenuAt } from './TabRowMenu'
import { LeftOpenMark } from './LeftOpenMark'
import { FileIcon, PageIcon } from './PageIcon'
import { tabLastSeen } from './left-open'
import { groupTabRows, sortTabRows } from './tab-tidy'
import { useTabTidy } from './tab-tidy-store'
import { workspaceOpenTabs } from './workspace-open-tabs'
import { useTabAiTitles } from '../../tab-titles/use-tab-ai-titles'
import './active-glass.css'

const FIELDS = [
  'activeWorktreeId',
  'unifiedTabsByWorktree',
  'browserTabsByWorktree',
  'tabsByWorktree',
  'groupsByWorktree',
  'openFiles'
] as const

type Row = {
  tabId: string
  label: string
  kind: PaneTabKind
  /** The page's id, for browser tabs. */
  pageId: string | null
  favicon: string | null
  loading: boolean
  shown: boolean
  lastSeen: number
  url: string | null
  /** A file tab's path, for its type icon. */
  filePath: string | null
  openedAt: number
}

export type WorkspaceOpenTabsView = { worktreeId: string; name: string; rows: Row[] } | null
type View = WorkspaceOpenTabsView

/** What the tab strip shows: a terminal's live title, else the tab's own label. */
export function terminalOrTabTitle(
  state: Pick<AppState, 'tabsByWorktree'>,
  worktreeId: string,
  tab: Pick<Tab, 'contentType' | 'entityId' | 'customLabel' | 'label'>
): string {
  const terminal =
    tab.contentType === 'terminal'
      ? state.tabsByWorktree[worktreeId]?.find((entry) => entry.id === tab.entityId)
      : undefined
  return tab.customLabel || terminal?.customTitle || terminal?.title || tab.label || 'Tab'
}

/**
 * The tabs open in the workspace on screen (pages, terminals, files) that no other sidebar list
 * shows: chats are under Chats, and a chat's own tabs under its row. Null when the workspace on
 * screen is not in the space.
 */
export function useWorkspaceOpenTabs(
  space: SpaceId,
  chats: readonly DashboardAgentRow[]
): WorkspaceOpenTabsView {
  const owners = useChatTabOwners((state) => state.byWorkspace)
  const rooms = useChatRooms((state) => state.rooms)
  const active = useAppStoreKey('activeWorktreeId', (id) => id)
  // Read when the workspace in use changes; space membership and names rarely change otherwise.
  const state = useAppStore.getState()
  const listed = Boolean(active) && spaceOfWorktree(state, active) === space
  const name = listed && active ? (findWorktreeById(state, active)?.displayName ?? '') : ''
  // One string, so the list redraws only when a row changes.
  const json = useAppStoreFields(FIELDS, (state) => {
    if (!listed || !active || state.activeWorktreeId !== active) {
      return 'null'
    }
    const chatTerminalIds = new Set<string>()
    for (const row of chats) {
      if (row.tab.worktreeId === active) {
        chatTerminalIds.add(row.tab.id)
        chatTerminalIds.add(row.paneKey.split(':')[0] ?? '')
      }
    }
    const mine = workspaceOwners(owners, active)
    const tabs = workspaceOpenTabs(
      state.unifiedTabsByWorktree[active] ?? [],
      chatTerminalIds,
      mine.links,
      {
        ids: new Set(Object.keys(mine.shared)),
        isRoom: (chat) => rooms[chat]?.on === true
      }
    )
    const pages = state.browserTabsByWorktree[active]
    const groups = state.groupsByWorktree[active] ?? []
    const view: View = {
      worktreeId: active,
      name,
      rows: tabs.map((tab) => {
        const page =
          tab.contentType === 'browser'
            ? pages?.find((candidate) => candidate.id === tab.entityId)
            : undefined
        return {
          tabId: tab.id,
          label: page ? liveTabTitle(tab, pages) : terminalOrTabTitle(state, active, tab),
          kind: paneTabKindOf(tab.contentType, tab.viewMode),
          pageId: page?.id ?? null,
          favicon: page?.faviconUrl ?? null,
          loading: page?.loading ?? false,
          shown: groups.some((group) => group.activeTabId === tab.id),
          lastSeen: tabLastSeen(tab),
          url: page?.url ?? null,
          filePath:
            tab.contentType === 'editor' || tab.contentType === 'diff'
              ? (state.openFiles.find((file) => file.id === tab.entityId)?.filePath ?? null)
              : null,
          openedAt: tab.createdAt
        }
      })
    }
    return JSON.stringify(view)
  })
  return JSON.parse(json) as View
}

/** Under Tabs: the rows of `useWorkspaceOpenTabs`. */
export function WorkspaceOpenTabRows({
  view
}: {
  view: WorkspaceOpenTabsView
}): React.JSX.Element | null {
  const [menu, setMenu] = React.useState<{ tabId: string; at: TabRowMenuAt } | null>(null)
  const sort = useTabTidy((state) => state.sort)
  const grouping = useTabTidy((state) => state.group)
  // Forca fork: short AI names; the tab's own title stays on hover.
  const aiTitles = useTabAiTitles(view?.worktreeId ?? null, view?.rows ?? [])
  if (!view || view.rows.length === 0) {
    return null
  }
  const { worktreeId } = view
  const groups = groupTabRows(
    sortTabRows(
      view.rows.map((row) => ({ ...row, title: aiTitles[row.tabId] ?? row.label })),
      sort
    ),
    grouping
  )
  const show = (tabId: string): void => {
    useAppStore.getState().activateTab(tabId, { worktreeId })
  }
  return (
    <div data-forca-workspace-open-tabs={worktreeId}>
      {groups.map((group) => (
        <div key={group.label ?? ''} className="flex flex-col gap-px px-1">
          {group.label ? (
            <div className="px-1.5 pt-1 text-[10.5px] text-muted-foreground/80">{group.label}</div>
          ) : null}
          {group.rows.map((row) => {
            const Icon = KIND_ICONS[row.kind]
            return (
              <div
                key={row.tabId}
                data-forca-workspace-open-tab={row.tabId}
                data-forca-active-glass={row.shown}
                aria-current={row.shown ? 'page' : undefined}
                role="button"
                tabIndex={0}
                onClick={() => show(row.tabId)}
                onContextMenu={(event) => setMenu({ tabId: row.tabId, at: menuAtPointer(event) })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    show(row.tabId)
                  }
                }}
                // The tab on screen gets its look from active-glass.css.
                className="group flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring"
              >
                {row.pageId ? (
                  <PageIcon url={row.url} favicon={row.favicon} loading={row.loading} />
                ) : row.filePath ? (
                  <FileIcon filePath={row.filePath} />
                ) : (
                  <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate" title={row.label}>
                  {row.title}
                </span>
                <LeftOpenMark lastSeen={row.lastSeen} pageId={row.pageId} />
                <TabRowMenu
                  worktreeId={worktreeId}
                  tabId={row.tabId}
                  inChat={false}
                  at={menu?.tabId === row.tabId ? menu.at : null}
                  onAtChange={(at) => setMenu(at ? { tabId: row.tabId, at } : null)}
                />
                <button
                  type="button"
                  aria-label="Close tab"
                  onClick={(event) => {
                    event.stopPropagation()
                    closeChipTab(worktreeId, row.tabId)
                  }}
                  className={TAB_ROW_BUTTON}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
