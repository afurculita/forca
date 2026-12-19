// Forca fork (fleet/plans/child-workspaces.md, step 1b): the places a new child can live, for the
// menu beside the "+" on Child workspaces. Pure, so it is tested without the store.
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import type { Repo } from '../../../../shared/repository/repo-types'

/** At most this many repos and folders each; the rest are one "Choose folder…" away. */
const MAX_PLACES = 6

/** The other git repos, and the folder projects with the workspace a chat opens in. */
export function childPlaceChoices(
  repos: readonly Pick<Repo, 'id' | 'kind' | 'displayName'>[],
  worktreesByRepo: Readonly<Record<string, readonly { id: string }[] | undefined>>,
  parentRepoId: string | null
): {
  repos: { repoId: string; name: string }[]
  folders: { worktreeId: string; name: string }[]
} {
  const others = repos.filter((repo) => repo.id !== parentRepoId)
  return {
    repos: others
      .filter((repo) => isGitRepoKind(repo))
      .slice(0, MAX_PLACES)
      .map((repo) => ({ repoId: repo.id, name: repo.displayName })),
    folders: others
      .filter((repo) => !isGitRepoKind(repo))
      .flatMap((repo) => {
        const worktreeId = worktreesByRepo[repo.id]?.[0]?.id
        return worktreeId ? [{ worktreeId, name: repo.displayName }] : []
      })
      .slice(0, MAX_PLACES)
  }
}

/** The new-workspace form's "Nest under" row stays hidden: the "+" on Child workspaces and the
 *  menu's "Move under…" make children (fleet/plans/child-workspaces.md, step 6). */
export function forcaShowsNestUnder(): boolean {
  return false
}
