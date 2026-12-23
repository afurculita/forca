// Forca fork (FOR-423): which workspace `forca://memory/<project>` opens the Memory page on.
//
// The Memory page keys a project by its memory scope, `project:<slug>`, where the slug is main's
// projectSlug (src/main/agent-memory/agent-memory-scopes.ts): the repo's git remote
// (`github.com/org/repo`) made folder-safe, or `local-<folder>-<hash of path>` with no remote. So
// the URL's project segment is that slug. The repo's id and its display name also match, for links
// people type. The page opens on a workspace of the repo: the active one when it is in the repo,
// else the repo's first live one. No match: null, and the page opens as it does from the rail.
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { sha256 } from '../../../../shared/hashing/sha256'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'

type MemoryRepo = Pick<Repo, 'id' | 'path' | 'displayName' | 'gitRemoteIdentity'>

function safeSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[^a-z0-9]+|-+$/g, '')
  return slug.slice(0, 120) || 'repo'
}

function basename(path: string): string {
  return (
    path
      .replace(/[\\/]+$/, '')
      .split(/[\\/]/)
      .pop() || path
  )
}

/** The same slug main's projectSlug gives; keep the two in step. */
export function memoryProjectSlug(repo: Pick<Repo, 'path' | 'gitRemoteIdentity'>): string {
  const remote = repo.gitRemoteIdentity?.canonicalKey
  if (remote) {
    return safeSlug(remote)
  }
  const bytes = sha256(new TextEncoder().encode(repo.path))
  const hash = Array.from(bytes.slice(0, 4), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `local-${safeSlug(basename(repo.path))}-${hash}`
}

/** The repo a project link names: its slug, then its id, then its display name. */
export function repoOfProject(repos: readonly MemoryRepo[], project: string): MemoryRepo | null {
  const wanted = project.toLowerCase()
  return (
    repos.find((repo) => memoryProjectSlug(repo) === wanted) ??
    repos.find((repo) => repo.id === project) ??
    repos.find((repo) => repo.displayName.toLowerCase() === wanted) ??
    null
  )
}

/** The workspace the Memory page opens on for `project`, or null when no repo matches. */
export function memoryProjectWorkspace(
  state: {
    repos: readonly MemoryRepo[]
    worktreesByRepo: Record<string, readonly Pick<Worktree, 'id' | 'isArchived'>[]>
    activeWorktreeId: string | null
  },
  project: string
): string | null {
  const repo = repoOfProject(state.repos, project)
  if (!repo) {
    return null
  }
  const active = state.activeWorktreeId
  if (active && getRepoIdFromWorktreeId(active) === repo.id) {
    return active
  }
  const worktrees = selectWorktreesByRepo(state)[repo.id] ?? []
  return (worktrees.find((worktree) => !worktree.isArchived) ?? worktrees[0])?.id ?? null
}
