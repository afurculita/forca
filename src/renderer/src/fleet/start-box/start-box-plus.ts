// Forca fork: while the sidebar Start box is on screen, the tab bars drop their own "+"
// (fleet/plans/launcher-sidebar.md, step 5). The box sets a flag on the page root, so a tab bar
// hides its button with this class and needs no store read. The floating terminal panel keeps its +.
import { isFloatingWorkspaceId } from '../../../../shared/workspace/identity/floating-workspace-worktree'
import { FORCA_START_BOX_IN_SIDEBAR } from './start-box-flag'

export function startBoxHidesPlusClassName(worktreeId: string): string {
  return FORCA_START_BOX_IN_SIDEBAR && !isFloatingWorkspaceId(worktreeId)
    ? '[:root[data-forca-start-box]_&]:hidden'
    : ''
}
