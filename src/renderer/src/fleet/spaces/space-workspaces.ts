import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { Worktree } from '../../../../shared/worktree/types'
import type { SpaceId } from './spaces-model'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'

/** A workspace as a space lists it: a git worktree, or a folder or multi-repo workspace. */
export type SpaceWorkspace = {
  /** The id tabs and activation use: the worktree id, or `folder:<id>`. */
  id: string
  displayName: string
  isPinned: boolean
  lastActivityAt: number
  folder: boolean
  /** The project the workspace belongs to; null for a folder workspace with no project. */
  repoId: string | null
}

type RepoLike = { id: string; projectGroupId?: string | null }
type GroupLike = { id: string }
type FolderLike = Pick<
  FolderWorkspace,
  | 'id'
  | 'name'
  | 'projectGroupId'
  | 'taskFolderMembers'
  | 'isArchived'
  | 'isPinned'
  | 'lastActivityAt'
>
type WorktreeLike = Pick<
  Worktree,
  'id' | 'displayName' | 'isArchived' | 'isPinned' | 'lastActivityAt'
>

export type SpaceCatalogInput = {
  repos: readonly RepoLike[]
  projectGroups: readonly GroupLike[]
  worktreesByRepo: Readonly<Record<string, readonly WorktreeLike[]>>
  folderWorkspaces: readonly FolderLike[]
  /** Each project's space when it is not the project itself (space records). */
  repoSpace?: ReadonlyMap<string, SpaceId>
}

/** Every space's workspaces (archived left out), and the folder groups that are spaces too. */
export type SpaceCatalog = {
  bySpace: ReadonlyMap<SpaceId, readonly SpaceWorkspace[]>
  spaceOf: ReadonlyMap<string, SpaceId>
  /** Project groups holding folder workspaces that no project of theirs can take. */
  folderGroups: readonly string[]
}

/**
 * The space of a folder or multi-repo workspace: the project of its first member repo, else the
 * first project in its project group, else its project group (a space of its own).
 */
export function folderWorkspaceSpace(folder: FolderLike, repos: readonly RepoLike[]): SpaceId {
  const known = new Set(repos.map((repo) => repo.id))
  const member = folder.taskFolderMembers?.find((entry) => entry.repoId && known.has(entry.repoId))
  if (member?.repoId) {
    return member.repoId
  }
  return (
    repos.find((repo) => repo.projectGroupId === folder.projectGroupId)?.id ?? folder.projectGroupId
  )
}

export function buildSpaceCatalog(input: SpaceCatalogInput): SpaceCatalog {
  const bySpace = new Map<SpaceId, SpaceWorkspace[]>()
  const spaceOf = new Map<string, SpaceId>()
  const add = (space: SpaceId, entry: SpaceWorkspace): void => {
    const list = bySpace.get(space)
    if (list) {
      list.push(entry)
    } else {
      bySpace.set(space, [entry])
    }
    spaceOf.set(entry.id, space)
  }
  const spaceOfRepo = (repoId: string): SpaceId => input.repoSpace?.get(repoId) ?? repoId
  for (const repo of input.repos) {
    for (const worktree of selectWorktreesByRepo(input)[repo.id] ?? []) {
      if (!worktree.isArchived) {
        add(spaceOfRepo(repo.id), {
          id: worktree.id,
          displayName: worktree.displayName,
          isPinned: worktree.isPinned,
          lastActivityAt: worktree.lastActivityAt,
          folder: false,
          repoId: repo.id
        })
      }
    }
  }
  const repoIds = new Set(input.repos.map((repo) => repo.id))
  const groupIds = new Set(input.projectGroups.map((group) => group.id))
  const folderGroups: string[] = []
  for (const folder of selectFolderWorkspaces(input)) {
    const owner = folderWorkspaceSpace(folder, input.repos)
    if (folder.isArchived || (!repoIds.has(owner) && !groupIds.has(owner))) {
      continue
    }
    if (!repoIds.has(owner) && !folderGroups.includes(owner)) {
      folderGroups.push(owner)
    }
    const space = repoIds.has(owner) ? spaceOfRepo(owner) : owner
    add(space, {
      id: folderWorkspaceKey(folder.id),
      displayName: folder.name,
      isPinned: folder.isPinned,
      lastActivityAt: folder.lastActivityAt,
      folder: true,
      repoId: repoIds.has(owner) ? owner : null
    })
  }
  return { bySpace, spaceOf, folderGroups }
}

/** Pinned workspaces first, then the most recently used. */
export function workspaceOrder(list: readonly SpaceWorkspace[]): SpaceWorkspace[] {
  return [...list].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt - a.lastActivityAt
  )
}
