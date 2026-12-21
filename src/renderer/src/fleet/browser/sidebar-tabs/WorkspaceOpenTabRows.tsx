import React from 'react'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { SpaceId } from '../../spaces/spaces-model'
import { useSpaceCatalog } from '../../spaces/space-data'
import type { SidebarTabsGroup } from '../../chat-rooms/sidebar-model'
import { useSidebarModel } from '../../chat-rooms/use-sidebar-model'
import type { TabRowMenuAt } from './TabRowMenu'
import { WorkspaceOpenTabRow } from './WorkspaceOpenTabRow'
import { StartBoxLandingRow } from '../../start-box/StartBoxLandingRow'
import { useStartBoxLanding } from '../../start-box/use-start-box-landing'
import { openTabRowData, type WorkspaceOpenTabRowData } from './open-tab-row-data'
import { useTabAiTitles } from '../../tab-titles/use-tab-ai-titles'
import { cn } from '@/lib/class-names'
import { SIDEBAR_GROUP_LABEL, SIDEBAR_LIST } from '../../spaces/sidebar-look'
import './active-glass.css'

export type WorkspaceOpenTabsView = {
  worktreeId: string
  name: string
  /** Every Tabs row's data, top rows and the rows under them. */
  rows: WorkspaceOpenTabRowData[]
  /** The sidebar model's Tabs list: groups, rows and one level of rows under them. */
  groups: SidebarTabsGroup[]
} | null
type View = WorkspaceOpenTabsView

/**
 * The tabs open in the workspace on screen (pages, terminals, files) that no other sidebar list
 * shows, as the sidebar model lists them (sidebar-model.ts). Null when the workspace on screen is
 * not in the space.
 */
export function useWorkspaceOpenTabs(space: SpaceId): WorkspaceOpenTabsView {
  const active = useAppStoreKey('activeWorktreeId', (id) => id)
  // The space catalog follows membership and names; a folder workspace has no worktree name.
  const catalog = useSpaceCatalog()
  const listed = active ? catalog.spaceOf.get(active) === space : false
  const entry = listed
    ? catalog.bySpace.get(space)?.find((workspace) => workspace.id === active)
    : undefined
  const name = entry && !entry.folder ? entry.displayName : ''
  const groups = useSidebarModel(active ?? '').tabs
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
      const tabs = new Map((state.unifiedTabsByWorktree[active] ?? []).map((tab) => [tab.id, tab]))
      const rows = groups
        .flatMap((group) => group.rows.flatMap((row) => [row, ...row.children]))
        .flatMap((row) => {
          const tab = tabs.get(row.tabId)
          return tab ? [openTabRowData(state, active, tab, row.on)] : []
        })
      const view: View = { worktreeId: active, name, rows, groups }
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
  // Forca fork: short AI names; the tab's own title stays on hover.
  const aiTitles = useTabAiTitles(view?.worktreeId ?? null, view?.rows ?? [])
  const landing = useStartBoxLanding(view?.worktreeId ?? '')
  if (!view || view.rows.length === 0) {
    return null
  }
  const { worktreeId } = view
  const byId = new Map(view.rows.map((row) => [row.tabId, row]))
  const draw = (tabId: string, depth: number) => {
    const row = byId.get(tabId)
    return row ? (
      <React.Fragment key={row.tabId}>
        <WorkspaceOpenTabRow
          worktreeId={worktreeId}
          row={row}
          title={aiTitles[row.tabId] ?? row.label}
          depth={depth}
          menuAt={menu?.tabId === row.tabId ? menu.at : null}
          onMenuAt={(at) => setMenu(at ? { tabId: row.tabId, at } : null)}
        />
        {/* Forca fork: while the Start box is open, a dashed row shows where its view lands. */}
        {landing && !landing.newRoom && landing.parentTabId === row.tabId ? (
          <StartBoxLandingRow indent={6 + (depth + 1) * 12} newRoom={false} />
        ) : null}
      </React.Fragment>
    ) : null
  }
  return (
    <div data-forca-workspace-open-tabs={worktreeId}>
      {landing?.newRoom ? (
        <div className={SIDEBAR_LIST}>
          <StartBoxLandingRow indent={6} newRoom />
        </div>
      ) : null}
      {view.groups.map((group) => (
        <div key={group.label ?? ''} className={cn('flex flex-col gap-px', SIDEBAR_LIST)}>
          {group.label ? <div className={SIDEBAR_GROUP_LABEL}>{group.label}</div> : null}
          {group.rows.map((row) => (
            <React.Fragment key={row.tabId}>
              {draw(row.tabId, 0)}
              {row.children.map((child) => draw(child.tabId, 1))}
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  )
}
