import type { AppState } from '@/store/types'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { bestWorkspace, liveWorktrees } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7): spaces by name, for meetings and Haiku, and the
 * workspace a link for a space opens in.
 */

export type NamedSpace = { id: string; name: string }

/** The workspace a link for this space opens in: the one on screen if it is there, else the best. */
export function spaceWorkspace(state: AppState, spaceId: string): string | null {
  return bestWorkspace(
    state,
    liveWorktrees(state).filter((worktree) => spaceOfWorktree(state, worktree.id) === spaceId)
  )
}

/** Every space with a live workspace, with its name. */
export function namedSpaces(state: AppState): NamedSpace[] {
  const ids = new Set<string>()
  for (const worktree of liveWorktrees(state)) {
    const spaceId = spaceOfWorktree(state, worktree.id)
    if (spaceId) {
      ids.add(spaceId)
    }
  }
  return [...ids]
    .map((id) => ({ id, name: spaceLooks(id)?.name ?? '' }))
    .filter((space) => space.name.trim().length > 0)
}

/** The space a meeting is about: the longest space name its title, else its notes, names. */
export function spaceNamedIn(
  event: { title: string; description: string },
  spaces: readonly NamedSpace[]
): NamedSpace | null {
  const byLength = spaces
    .filter((space) => space.name.trim().length >= 3)
    .toSorted((a, b) => b.name.length - a.name.length)
  for (const text of [event.title, event.description]) {
    const found = byLength.find((space) => namesWord(text, space.name.trim()))
    if (found) {
      return found
    }
  }
  return null
}

function namesWord(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(text)
}
