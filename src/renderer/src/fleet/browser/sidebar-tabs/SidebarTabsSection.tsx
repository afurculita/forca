import React from 'react'
import { Plus } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import type { SpaceInfo } from '../../spaces/space-data'
import { WorkspaceOpenTabRows, useWorkspaceOpenTabs } from './WorkspaceOpenTabRows'
import { LeftOpenReview } from './LeftOpenReview'
import { TabAutoTidy, TabsTidyMenu } from './TabsTidyMenu'
import { openNewTabHere } from './open-tabs'
import { moveSpaceFolderPages } from './retire-space-tabs'
import { TabsMoveOutDrop } from '../../chat-rooms/RoomMoveDrops'
import { SideBySideShelf } from '../../chat-rooms/SideBySideShelf'
import { TasksTabRow } from '../../trackers/tasks-tab/TasksTabRow'
import { SIDEBAR_LIST } from '../../spaces/sidebar-look'

/**
 * The tabs of the workspace on screen: pages, terminals and files, the same tabs as its tab
 * strip. Chats are under Chats, and what a chat opened lists under that chat's row.
 */
export function SidebarTabsSection({
  space,
  chats,
  label
}: {
  space: SpaceInfo
  /** The space's chat rows, for the tidy and left-open menus. */
  chats: readonly DashboardAgentRow[]
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const view = useWorkspaceOpenTabs(space.id)
  const active = useAppStoreKey('activeWorktreeId', (id) => id)
  const ready = useAppStoreKey('workspaceSessionReady', (value) => value)
  const shownWorkspace = view?.worktreeId ?? null
  React.useEffect(() => {
    if (ready) {
      moveSpaceFolderPages(space.id)
    }
  }, [space.id, active, ready])
  return (
    <>
      {/* The "Side by side" shelf, only while the workspace has an outside split (FOR-453). */}
      {view ? <SideBySideShelf view={view} label={label} /> : null}
      <div data-forca-sidebar-tabs={space.id}>
        {/* A room's row dropped here leaves its room and is yours (FOR-450). */}
        <TabsMoveOutDrop worktreeId={view?.worktreeId ?? active}>
          {label(
            <>
              <span>Tabs</span>
              <span className="ms-auto flex items-center gap-1">
                <LeftOpenReview space={space.id} chats={chats} />
                <TabsTidyMenu space={space.id} chats={chats} />
                <TabAutoTidy space={space.id} chats={chats} />
                <button
                  type="button"
                  aria-label="New tab"
                  title="New tab"
                  onClick={openNewTabHere}
                  className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Plus className="size-3.5" />
                </button>
              </span>
            </>
          )}
          {/* Every workspace's fixed Tasks tab, first under Tabs (FOR-543). */}
          {shownWorkspace ? (
            <div className={SIDEBAR_LIST}>
              <TasksTabRow worktreeId={shownWorkspace} />
            </div>
          ) : null}
          {view && view.rows.length > 0 ? (
            <WorkspaceOpenTabRows view={view} />
          ) : (
            <button
              type="button"
              onClick={openNewTabHere}
              className="w-full px-2 py-1 text-left text-[12px] text-muted-foreground hover:text-foreground"
            >
              No tabs open{view?.name ? ` in ${view.name}` : ''}.
            </button>
          )}
        </TabsMoveOutDrop>
      </div>
    </>
  )
}
