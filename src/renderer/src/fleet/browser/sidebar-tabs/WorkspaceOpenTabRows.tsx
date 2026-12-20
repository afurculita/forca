import React from 'react'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { SpaceId } from '../../spaces/spaces-model'
import { useSpaceCatalog } from '../../spaces/space-data'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { useChatRooms } from '../../chat-rooms/chat-room-store'
import { workspaceOwners } from '../../chat-rooms/tab-owner-model'
import { liveTabTitle } from '../../chat-rooms/chat-chips-model'
import type { TabRowMenuAt } from './TabRowMenu'
import { WorkspaceOpenTabRow } from './WorkspaceOpenTabRow'
import { StartBoxLandingRow } from '../../start-box/StartBoxLandingRow'
import { useStartBoxLanding } from '../../start-box/use-start-box-landing'
import { useLooseTrees } from '../../chat-rooms/loose-tree-store'
import { looseTreeRows, looseTrees, workspaceLooseLinks } from '../../chat-rooms/loose-tree-model'
import { tabLastSeen } from './left-open'
import { groupTabRows, sortTabRows } from './tab-tidy'
import { useTabTidy } from './tab-tidy-store'
import { workspaceOpenTabs } from './workspace-open-tabs'
import { useTabAiTitles } from '../../tab-titles/use-tab-ai-titles'
import { useOnScreenTabIds } from '../../chat-rooms/use-on-screen-tabs'
import { cn } from '@/lib/class-names'
import { SIDEBAR_GROUP_LABEL, SIDEBAR_LIST } from '../../spaces/sidebar-look'
import './active-glass.css'

export type WorkspaceOpenTabRowData = {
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

export type WorkspaceOpenTabsView = {
  worktreeId: string
  name: string
  rows: WorkspaceOpenTabRowData[]
} | null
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
  // The space catalog follows membership and names; a folder workspace has no worktree name.
  const catalog = useSpaceCatalog()
  const listed = active ? catalog.spaceOf.get(active) === space : false
  const entry = listed
    ? catalog.bySpace.get(space)?.find((workspace) => workspace.id === active)
    : undefined
  const name = entry && !entry.folder ? entry.displayName : ''
  // The one highlight: the tabs on screen now, not every pane's selected tab.
  const onScreen = useOnScreenTabIds(active ?? '')
  // One string, so the list redraws only when a row changes.
  const json = useAppStoreFields(
    [
      'activeWorktreeId',
      'unifiedTabsByWorktree',
      'browserTabsByWorktree',
      'tabsByWorktree',
      'openFiles'
    ],
    (state) => {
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
            shown: onScreen.has(tab.id),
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
    }
  )
  return JSON.parse(json) as View
}

/** Under Tabs: the rows of `useWorkspaceOpenTabs`, with what was opened from a row under it. */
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
  const landing = useStartBoxLanding(view?.worktreeId ?? '')
  const loose = useLooseTrees((state) =>
    view ? workspaceLooseLinks(state.byWorkspace, view.worktreeId) : null
  )
  if (!view || view.rows.length === 0) {
    return null
  }
  const { worktreeId } = view
  const titled = view.rows.map((row) => ({ ...row, title: aiTitles[row.tabId] ?? row.label }))
  const byId = new Map(titled.map((row) => [row.tabId, row]))
  // fleet/plans/room-tree.md, step 6: a view opened from another sits under it.
  const trees = looseTrees(
    loose ?? {},
    titled.map((row) => row.tabId)
  )
  const topIds = new Set(trees.top)
  const groups = groupTabRows(
    sortTabRows(
      titled.filter((row) => topIds.has(row.tabId)),
      sort
    ),
    grouping
  )
  const draw = (row: (typeof titled)[number], depth: number) => (
    <React.Fragment key={row.tabId}>
      <WorkspaceOpenTabRow
        worktreeId={worktreeId}
        row={row}
        title={row.title}
        depth={depth}
        menuAt={menu?.tabId === row.tabId ? menu.at : null}
        onMenuAt={(at) => setMenu(at ? { tabId: row.tabId, at } : null)}
      />
      {/* Forca fork: while the Start box is open, a dashed row shows where its view lands. */}
      {landing && !landing.newRoom && landing.parentTabId === row.tabId ? (
        <StartBoxLandingRow indent={6 + (depth + 1) * 12} newRoom={false} />
      ) : null}
    </React.Fragment>
  )
  return (
    <div data-forca-workspace-open-tabs={worktreeId}>
      {landing?.newRoom ? (
        <div className={SIDEBAR_LIST}>
          <StartBoxLandingRow indent={6} newRoom />
        </div>
      ) : null}
      {groups.map((group) => (
        <div key={group.label ?? ''} className={cn('flex flex-col gap-px', SIDEBAR_LIST)}>
          {group.label ? <div className={SIDEBAR_GROUP_LABEL}>{group.label}</div> : null}
          {group.rows.map((row) => (
            <React.Fragment key={row.tabId}>
              {draw(row, 0)}
              {looseTreeRows(trees.children.get(row.tabId) ?? []).map((child) => {
                const childRow = byId.get(child.tabId)
                return childRow ? draw(childRow, child.depth + 1) : null
              })}
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  )
}
