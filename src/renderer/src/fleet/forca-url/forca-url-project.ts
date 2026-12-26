// Forca fork (FOR-522, fleet/plans/more-urls.md phase 3): `forca://project/<slug>` opens the
// project's space and the workspace used last in the project. The slug is Memory's project slug
// (the git remote, made folder-safe), so one name works for both; a repo id or display name too.
import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { activateAndRevealWorktreeWithOutcome } from '@/lib/workspace/activation/worktree-activation'
import type { Repo } from '../../../../shared/repository/repo-types'
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import { useSpaces } from '../spaces/spaces-store'
import { spaceOfWorktree } from '../spaces/space-data'
import { memoryProjectSlug, repoOfProject } from './forca-url-memory-project'
import { gone, OPENED, type NavigateOutcome } from './forca-url-outcome'

export function projectLink(repo: Pick<Repo, 'path' | 'gitRemoteIdentity'>): string {
  return formatForcaUrl({ kind: 'project', project: memoryProjectSlug(repo) })
}

/** The project's workspace to open: the one on screen, else the space's last, else the newest. */
function projectWorkspace(repoId: string): string | null {
  const state = useAppStore.getState()
  const active = state.activeWorktreeId
  if (active && getRepoIdFromWorktreeId(active) === repoId) {
    return active
  }
  const worktrees = (selectWorktreesByRepo(state)[repoId] ?? []).filter((w) => !w.isArchived)
  const space = worktrees[0] ? spaceOfWorktree(state, worktrees[0].id) : null
  const last = space ? useSpaces.getState().lastWorktree[space] : null
  if (last && worktrees.some((worktree) => worktree.id === last)) {
    return last
  }
  const sorted = [...worktrees].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt - a.lastActivityAt
  )
  return sorted[0]?.id ?? null
}

/** Puts the project's workspace on screen, in its space; the workspace id, or null. */
export function showProjectWorkspace(repoId: string): string | null {
  const state = useAppStore.getState()
  const worktreeId = projectWorkspace(repoId)
  if (!worktreeId) {
    return null
  }
  const space = spaceOfWorktree(state, worktreeId)
  if (useSpaces.getState().on && space) {
    useSpaces.getState().enter(space, worktreeId, Date.now())
  }
  return 'opened' in activateAndRevealWorktreeWithOutcome(worktreeId) ? worktreeId : null
}

export function openProjectUrl(project: string): NavigateOutcome {
  const repo = repoOfProject(useAppStore.getState().repos, project)
  return repo && showProjectWorkspace(repo.id) ? OPENED : gone('project')
}
