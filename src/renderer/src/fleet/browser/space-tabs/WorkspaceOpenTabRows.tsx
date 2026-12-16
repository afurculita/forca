import React from 'react'
import { X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { SpaceId } from '../../spaces/spaces-model'
import { spaceOfWorktree } from '../../spaces/space-data'
import { KIND_ICONS } from '../../pane-tab-kinds/PaneAllowedTabsMenu'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { workspaceOwners } from '../../chat-rooms/tab-owner-model'
import { liveTabTitle } from '../../chat-rooms/chat-chips-model'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { TabRowMenu, TAB_ROW_BUTTON } from './TabRowMenu'
import { LeftOpenMark } from './LeftOpenMark'
import { tabLastSeen } from './left-open'
import { groupTabRows, sortTabRows } from './tab-tidy'
import { useTabTidy } from './tab-tidy-store'
import { useSpaceTabPins } from './space-tab-pins-store'
import { workspaceOpenTabs } from './workspace-open-tabs'
import type { SpaceTabRef } from './space-tab-pins'

const FIELDS = [
  'activeWorktreeId',
  'unifiedTabsByWorktree',
  'browserTabsByWorktree',
  'tabsByWorktree',
  'groupsByWorktree'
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
  openedAt: number
}

export type WorkspaceOpenTabsView = { worktreeId: string; name: string; rows: Row[] } | null
type View = WorkspaceOpenTabsView

const EMPTY_PINS: readonly SpaceTabRef[] = []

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
 * Every other tab open in the workspace on screen — pages, terminals, files — that no other
 * sidebar list shows. Chats are under Chats, a chat's own tabs under its row, and pinned tabs under
 * Tabs. Null while you are in the space folder's workspace, whose tabs Tabs lists already.
 */
export function useWorkspaceOpenTabs(
  space: SpaceId,
  homeId: string | null,
  chats: readonly DashboardAgentRow[]
): WorkspaceOpenTabsView {
  const owners = useChatTabOwners((state) => state.byWorkspace)
  const pins = useSpaceTabPins((state) => state.pins[space] ?? EMPTY_PINS)
  const active = useAppStoreKey('activeWorktreeId', (id) => id)
  // Read when the workspace in use changes; space membership and names rarely change otherwise.
  const state = useAppStore.getState()
  const listed = Boolean(active) && active !== homeId && spaceOfWorktree(state, active) === space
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
    const pinned = new Set(pins.filter((pin) => pin.worktreeId === active).map((pin) => pin.tabId))
    const tabs = workspaceOpenTabs(
      state.unifiedTabsByWorktree[active] ?? [],
      chatTerminalIds,
      workspaceOwners(owners, active).links,
      pinned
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
          openedAt: tab.createdAt
        }
      })
    }
    return JSON.stringify(view)
  })
  return JSON.parse(json) as View
}

/** Under Tabs: the rows of `useWorkspaceOpenTabs`, headed "Open in <workspace>". */
export function WorkspaceOpenTabRows({
  view
}: {
  view: WorkspaceOpenTabsView
}): React.JSX.Element | null {
  const [menuTabId, setMenuTabId] = React.useState<string | null>(null)
  const sort = useTabTidy((state) => state.sort)
  const grouping = useTabTidy((state) => state.group)
  if (!view || view.rows.length === 0) {
    return null
  }
  const { worktreeId } = view
  const groups = groupTabRows(
    sortTabRows(
      view.rows.map((row) => ({ ...row, title: row.label })),
      sort
    ),
    grouping
  )
  const show = (tabId: string): void => {
    useAppStore.getState().activateTab(tabId, { worktreeId })
  }
  return (
    <div data-forca-workspace-open-tabs={worktreeId}>
      <div className="truncate px-2.5 pt-2 pb-0.5 text-[11px] text-muted-foreground">
        Open in {view.name || 'this workspace'}
      </div>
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
                role="button"
                tabIndex={0}
                onClick={() => show(row.tabId)}
                onContextMenu={(event) => {
                  event.preventDefault()
                  setMenuTabId(row.tabId)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    show(row.tabId)
                  }
                }}
                className={cn(
                  'group flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring',
                  row.shown && 'bg-accent text-foreground'
                )}
              >
                {row.pageId ? (
                  <BrowserFavicon
                    faviconUrl={row.favicon}
                    loading={row.loading}
                    className="size-4 shrink-0"
                    fallbackClassName="text-muted-foreground"
                  />
                ) : (
                  <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate">{row.label}</span>
                <LeftOpenMark lastSeen={row.lastSeen} pageId={row.pageId} />
                <TabRowMenu
                  worktreeId={worktreeId}
                  tabId={row.tabId}
                  pageId={row.pageId}
                  inChat={false}
                  open={menuTabId === row.tabId}
                  onOpenChange={(open) => setMenuTabId(open ? row.tabId : null)}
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
