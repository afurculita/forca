// Where each scope of the shared agent memory lives: `~/.orca/memory/you/` for the person, and
// `~/.orca/memory/projects/<slug>/` for a repo, keyed by its remote so every worktree shares it.
// Forca fork: a repo's MEMORY.md itself lives in the repo when it is here (agent-memory-repo-memory).
import { createHash } from 'node:crypto'
import { basename, join, relative, isAbsolute } from 'node:path'
import type { Repo } from '../../shared/repository/repo-types'
import { getRepoIdFromWorktreeId } from '../../shared/worktree/id'
import { connectorStateFolder } from '../bots/core/profile-state-root'
import { noteAgentMemoryRepo } from './agent-memory-repo-memory'

export type AgentMemoryScope =
  | { kind: 'you'; key: 'you'; label: string; folder: string }
  | {
      kind: 'project'
      key: `project:${string}`
      label: string
      folder: string
      slug: string
      /** Forca fork: the repo's folder on this machine, where its knowledge base lives. */
      repoPath?: string
    }

export function agentMemoryRoot(): string {
  return connectorStateFolder('memory')
}

export function youScope(root: string): AgentMemoryScope {
  return { kind: 'you', key: 'you', label: 'You', folder: join(root, 'you') }
}

export function projectScope(
  root: string,
  repo: Pick<Repo, 'path' | 'displayName' | 'gitRemoteIdentity'>
): AgentMemoryScope {
  const slug = projectSlug(repo)
  // Forca fork: so a scope made from its key alone still finds the repo its memory lives in.
  noteAgentMemoryRepo(slug, repo.path)
  return {
    kind: 'project',
    key: `project:${slug}`,
    label: `Project ${repo.displayName || basename(repo.path)}`,
    folder: join(root, 'projects', slug),
    slug,
    repoPath: repo.path
  }
}

/** The scope an inbox line names by its key; null for a key that names neither. */
export function scopeOfKey(root: string, key: string): AgentMemoryScope | null {
  if (key === 'you') {
    return youScope(root)
  }
  const slug = /^project:([a-z0-9][a-z0-9._-]*)$/.exec(key)?.[1]
  return slug
    ? {
        kind: 'project',
        key: `project:${slug}`,
        label: `Project ${slug}`,
        folder: join(root, 'projects', slug),
        slug
      }
    : null
}

/** The remote's canonical key (`github.com/org/repo`) as a folder name, so clones on other
 *  machines share it; a repo without a remote is named by its folder and a hash of its path. */
export function projectSlug(repo: Pick<Repo, 'path' | 'gitRemoteIdentity'>): string {
  const remote = repo.gitRemoteIdentity?.canonicalKey
  if (remote) {
    return safeSlug(remote)
  }
  const hash = createHash('sha256').update(repo.path).digest('hex').slice(0, 8)
  return `local-${safeSlug(basename(repo.path))}-${hash}`
}

function safeSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[^a-z0-9]+|-+$/g, '')
  return slug.slice(0, 120) || 'repo'
}

/** The repo a workspace belongs to, by its worktree id; folder workspaces have none. */
export function repoOfWorkspace(
  repos: readonly Repo[],
  workspaceId: string | null | undefined
): Repo | null {
  if (!workspaceId) {
    return null
  }
  const repoId = getRepoIdFromWorktreeId(workspaceId)
  return repos.find((repo) => repo.id === repoId) ?? null
}

/** The repo whose folder holds `path`, the deepest when repos nest. */
export function repoOfPath(repos: readonly Repo[], path: string | null | undefined): Repo | null {
  if (!path) {
    return null
  }
  let best: Repo | null = null
  for (const repo of repos) {
    const inside = relative(repo.path, path)
    const holds = inside === '' || (!inside.startsWith('..') && !isAbsolute(inside))
    if (holds && (!best || repo.path.length > best.path.length)) {
      best = repo
    }
  }
  return best
}
