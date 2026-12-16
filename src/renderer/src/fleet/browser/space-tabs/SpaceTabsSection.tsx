import React from 'react'
import { Copy, Ellipsis, Globe, Plus, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { SpaceInfo } from '../../spaces/space-data'
import type { SpaceWorkspace } from '../../spaces/space-workspaces'
import { homeWorktreeId } from '../../spaces/space-home'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { openInSpace, showSpaceTab, spaceSidePane } from './space-tabs'
import { moveTabToSpace, moveTabToWorkspace } from './space-tab-move'
import { useSpacePane } from './space-pane-store'
import { SpaceTabRefRows, useHasSpaceTabRefs } from './SpaceTabRefRows'
import { KeepLoadedMenuItem } from '../keep-loaded/KeepLoadedMenuItem'
import { WorkspaceOpenTabRows, useWorkspaceOpenTabs } from './WorkspaceOpenTabRows'
import { LeftOpenReview } from './LeftOpenReview'
import { TabAutoTidy, TabsTidyMenu } from './TabsTidyMenu'
import { groupTabRows, sortTabRows } from './tab-tidy'
import { useTabTidy } from './tab-tidy-store'
import { tabLastSeen } from './left-open'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'

const EMPTY: readonly BrowserWorkspace[] = []

function host(url: string): string {
  try {
    return new URL(url).host || url
  } catch {
    return url
  }
}

/** The page on screen for the space: its folder's active tab, in the folder or in the side pane. */
function useShownTabId(homeId: string | null): string | null {
  const open = useSpacePane((state) => state.open)
  const full = useSpacePane((state) => state.full)
  return useAppStore((state) => {
    if (!homeId) {
      return null
    }
    const pane = spaceSidePane(state, { open, full })
    const onScreen = state.activeWorktreeId === homeId || pane?.worktreeId === homeId
    if (!onScreen) {
      return null
    }
    const groupId = state.activeGroupIdByWorktree[homeId]
    const groupTab = groupId
      ? state.groupsByWorktree[homeId]?.find((group) => group.id === groupId)?.activeTabId
      : null
    const unified = state.unifiedTabsByWorktree[homeId]?.find((tab) => tab.id === groupTab)
    return unified?.contentType === 'browser' ? unified.entityId : null
  })
}

function MoveMenu({
  tab,
  space,
  spaces,
  workspaces,
  open,
  onOpenChange
}: {
  tab: BrowserWorkspace
  space: SpaceInfo
  spaces: readonly SpaceInfo[]
  workspaces: readonly SpaceWorkspace[]
  /** Right-clicking the row opens this same menu. */
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const others = spaces.filter((entry) => entry.id !== space.id)
  const ref = { id: tab.id, url: tab.url, title: tab.title }
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Tab actions"
          onClick={(event) => event.stopPropagation()}
          className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100"
        >
          <Ellipsis className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="scrollbar-sleek max-h-96 min-w-56 overflow-y-auto"
      >
        <DropdownMenuItem onSelect={() => window.api.ui.writeClipboardText(tab.url)}>
          <Copy className="size-3.5" />
          Copy Link
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void window.api.shell.openUrl(tab.url)}>
          <Globe className="size-3.5" />
          Open in Default Browser
        </DropdownMenuItem>
        <KeepLoadedMenuItem browserTabId={tab.id} menuKind="dropdown" />
        <DropdownMenuSeparator />
        {workspaces.length > 0 ? (
          <>
            <DropdownMenuLabel>Move into a workspace of {space.name}</DropdownMenuLabel>
            {workspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace.id}
                onSelect={() => moveTabToWorkspace(ref, workspace.id, workspace.displayName)}
              >
                {workspace.displayName}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        ) : null}
        {others.length > 0 ? (
          <>
            <DropdownMenuLabel>Move to another space</DropdownMenuLabel>
            {others.map((entry) => (
              <DropdownMenuItem
                key={entry.id}
                onSelect={() => void moveTabToSpace(ref, entry.id, entry.name)}
              >
                {entry.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <div className="px-2 py-1 text-[11px] text-muted-foreground">
          Moving opens the page again, so its back history stays behind.
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            useAppStore.getState().closeBrowserTab(tab.id, { preserveWorktreeSelection: true })
          }
        >
          Close Tab
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The space's tabs: browser tabs of its folder workspace, oldest first, like the mockup; then its
 * other space tabs and pins; then the rest of what is open in the workspace on screen.
 */
export function SpaceTabsSection({
  space,
  spaces,
  workspaces,
  chats,
  label
}: {
  space: SpaceInfo
  spaces: readonly SpaceInfo[]
  /** The space's workspaces other than its folder's, for "Move into a workspace". */
  workspaces: readonly SpaceWorkspace[]
  /** The space's chat rows, so the workspace's other open tabs leave them out. */
  chats: readonly DashboardAgentRow[]
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const records = useSpaceRecords((state) => state.records)
  const homeId = useAppStore((state) => homeWorktreeId(state, space.id, records))
  const tabs = useAppStoreKey('browserTabsByWorktree', (all) =>
    homeId ? (all[homeId] ?? EMPTY) : EMPTY
  )
  const shownTabId = useShownTabId(homeId)
  const sort = useTabTidy((state) => state.sort)
  const grouping = useTabTidy((state) => state.group)
  const homeTabs = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    homeId ? all[homeId] : undefined
  )
  const ordered = groupTabRows(
    sortTabRows(
      tabs.map((tab) => {
        const strip = homeTabs?.find((entry) => entry.entityId === tab.id)
        return {
          tab,
          title: tab.title || host(tab.url) || 'New Tab',
          url: tab.url,
          kind: 'browser',
          openedAt: strip?.createdAt ?? 0,
          lastSeen: strip ? tabLastSeen(strip) : 0
        }
      }),
      sort
    ),
    grouping
  )
  const openHere = useWorkspaceOpenTabs(space.id, homeId, chats)
  const hasRefs = useHasSpaceTabRefs(space.id, homeId) || (openHere?.rows.length ?? 0) > 0
  const [menuTabId, setMenuTabId] = React.useState<string | null>(null)
  const newTab = (): void => {
    const url = useAppStore.getState().browserDefaultUrl ?? 'about:blank'
    void openInSpace(space.id, url, { focusAddressBar: true })
  }
  return (
    <div data-forca-space-tabs={space.id}>
      {label(
        <>
          <span>Tabs</span>
          <span className="ms-auto flex items-center gap-1">
            <LeftOpenReview space={space.id} chats={chats} />
            <TabsTidyMenu space={space.id} chats={chats} />
            <TabAutoTidy space={space.id} chats={chats} />
            <button
              type="button"
              aria-label="New space tab"
              title="New space tab"
              onClick={newTab}
              className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          </span>
        </>
      )}
      {tabs.length === 0 && hasRefs ? null : tabs.length === 0 ? (
        <button
          type="button"
          onClick={newTab}
          className="w-full px-2 py-1 text-left text-[12px] text-muted-foreground hover:text-foreground"
        >
          No tabs yet. Pages you open yourself land here.
        </button>
      ) : (
        <>
          {ordered.map((group) => (
            <div key={group.label ?? ''} className="flex flex-col gap-px px-1">
              {group.label ? (
                <div className="px-1.5 pt-1 text-[10.5px] text-muted-foreground/80">
                  {group.label}
                </div>
              ) : null}
              {group.rows.map(({ tab }) => {
                const shown = tab.id === shownTabId
                return (
                  <div
                    key={tab.id}
                    data-forca-space-tab={tab.id}
                    role="button"
                    tabIndex={0}
                    title={tab.url}
                    onClick={() => homeId && showSpaceTab(space.id, homeId, tab.id)}
                    onContextMenu={(event) => {
                      event.preventDefault()
                      setMenuTabId(tab.id)
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && homeId) {
                        event.preventDefault()
                        showSpaceTab(space.id, homeId, tab.id)
                      }
                    }}
                    className={cn(
                      'group flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring',
                      shown && 'bg-accent text-foreground'
                    )}
                  >
                    <BrowserFavicon
                      faviconUrl={tab.faviconUrl}
                      loading={tab.loading}
                      className="size-4 shrink-0"
                      fallbackClassName="text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {tab.title || host(tab.url) || 'New Tab'}
                    </span>
                    <MoveMenu
                      tab={tab}
                      space={space}
                      spaces={spaces}
                      workspaces={workspaces}
                      open={menuTabId === tab.id}
                      onOpenChange={(open) => setMenuTabId(open ? tab.id : null)}
                    />
                    <button
                      type="button"
                      aria-label="Close tab"
                      onClick={(event) => {
                        event.stopPropagation()
                        useAppStore
                          .getState()
                          .closeBrowserTab(tab.id, { preserveWorktreeSelection: true })
                      }}
                      className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </>
      )}
      <SpaceTabRefRows space={space.id} homeId={homeId} />
      <WorkspaceOpenTabRows view={openHere} />
    </div>
  )
}
