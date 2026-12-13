import { isFolderWorkspaceInstanceId, splitWorktreeId } from '../../../../../shared/worktree/id'

/**
 * The key a pin or a visit belongs to: the project (repo id) for git workspaces, the workspace
 * itself for a folder workspace, whose project folder other workspaces share.
 */
export function fleetProjectScopeKey(worktreeId: string | null | undefined): string | null {
  if (!worktreeId) {
    return null
  }
  if (isFolderWorkspaceInstanceId(worktreeId)) {
    return `workspace:${worktreeId}`
  }
  const parsed = splitWorktreeId(worktreeId)
  return parsed ? `repo:${parsed.repoId}` : `workspace:${worktreeId}`
}
