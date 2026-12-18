import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-identity'
import { isFloatingWorkspaceId } from '../../../../shared/workspace/identity/floating-workspace-worktree'
import { isPersonWorkspaceKey } from '../../../../shared/workspace/identity/person-workspace-key'
import { useSpaces } from '../spaces/spaces-store'

/**
 * Forca fork (fleet/plans/no-tab-strip.md): whether this workspace's panes show the quiet head
 * instead of a tab strip. Only in the main window with spaces mode on, where the sidebar lists
 * every tab. The floating panel, tab windows and a teammate's workspace keep their strip.
 */
export function useSidebarOnlyTabs(worktreeId: string): boolean {
  const on = useSpaces((state) => state.on && state.sidebarOnlyTabs)
  return (
    on && isMainWindow() && !isFloatingWorkspaceId(worktreeId) && !isPersonWorkspaceKey(worktreeId)
  )
}
