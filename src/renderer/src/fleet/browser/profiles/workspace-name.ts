import type { AppState } from '@/store/types'
import { findFirstIndexedWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner-index'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'

/** The name the sidebar shows for a workspace or folder. */
export function worktreeDisplayName(
  state: Pick<AppState, 'folderWorkspaces' | 'worktreesByRepo'>,
  worktreeId: string
): string {
  const scope = parseWorkspaceKey(worktreeId)
  return (
    (scope?.type === 'folder'
      ? selectFolderWorkspaces(state).find((folder) => folder.id === scope.folderWorkspaceId)?.name
      : findFirstIndexedWorktree(selectWorktreesByRepo(state), worktreeId)?.displayName) ||
    'this workspace'
  )
}
