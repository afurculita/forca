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

/** A space a text names, and whether the name is clear enough to act on alone. */
export type NamedMatch = { space: NamedSpace; clear: boolean }

/**
 * The space the first text that names one names: the longest whole-word name. Clear only when
 * that name has 4 letters or more and no other space is named there, apart from names inside it
 * ("Payments" in "Payments API"); else it is only worth a suggestion (link-routing-next.md, step 7).
 */
export function spaceNamedInTexts(
  texts: readonly (string | null)[],
  spaces: readonly NamedSpace[]
): NamedMatch | null {
  const byLength = spaces
    .filter((space) => space.name.trim().length >= 3)
    .toSorted((a, b) => b.name.length - a.name.length)
  for (const text of texts) {
    const found = text ? byLength.filter((space) => namesWord(text, space.name.trim())) : []
    const [space] = found
    if (space) {
      const name = space.name.trim().toLowerCase()
      const others = found.filter(
        (other) => other.id !== space.id && !name.includes(other.name.trim().toLowerCase())
      )
      return { space, clear: name.length >= 4 && others.length === 0 }
    }
  }
  return null
}

/** The space a meeting is about: named in its title, else its notes. */
export function spaceNamedIn(
  event: { title: string; description: string },
  spaces: readonly NamedSpace[]
): NamedMatch | null {
  return spaceNamedInTexts([event.title, event.description], spaces)
}

function namesWord(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(text)
}
