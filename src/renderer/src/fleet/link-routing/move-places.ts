import type { SpaceCatalog } from '../spaces/space-workspaces'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 5): every place a link can move to, from the
 * space catalog: each space's workspaces, folder and remote ones too. Recent first; a search
 * matches the space and workspace names. Pure, so it is easy to test.
 */

export type MovePlace = {
  worktreeId: string
  name: string
  spaceName: string | null
  spaceColor: string | null
  lastActivityAt: number
}

// Places a search shows at most; a longer list asks for more letters.
export const MAX_MATCHES = 30
// Places shown before you type.
export const RECENT_PLACES = 6

export function movePlaces(
  catalog: SpaceCatalog,
  spaces: readonly { id: string; name: string; color: string }[]
): MovePlace[] {
  const byId = new Map(spaces.map((space) => [space.id, space]))
  return [...catalog.bySpace.entries()].flatMap(([spaceId, workspaces]) => {
    const space = byId.get(spaceId) ?? null
    return workspaces.map((workspace) => ({
      worktreeId: workspace.id,
      name: workspace.displayName,
      spaceName: space?.name ?? null,
      spaceColor: space?.color ?? null,
      lastActivityAt: workspace.lastActivityAt
    }))
  })
}

function words(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[\s·/:_-]+/)
    .filter(Boolean)
}

/** How well a place fits the search: 0 does not match; higher is better. */
function fit(place: MovePlace, query: string): number {
  const typed = words(query)
  if (typed.length === 0) {
    return 1
  }
  const name = place.name.toLowerCase()
  const space = (place.spaceName ?? '').toLowerCase()
  const text = `${space} ${name}`
  if (!typed.every((word) => text.includes(word))) {
    return 0
  }
  const whole = query.trim().toLowerCase()
  if (name === whole || space === whole) {
    return 4
  }
  const starts = [...words(name), ...words(space)]
  return typed.every((word) => starts.some((part) => part.startsWith(word))) ? 3 : 2
}

/**
 * The places to offer: with no search, the most recent ones; with a search, every match, best
 * and then most recent first. `except` (where the page is now) is left out.
 */
export function rankPlaces(
  places: readonly MovePlace[],
  query: string,
  except: ReadonlySet<string>
): { shown: MovePlace[]; more: number } {
  const ranked = places
    .filter((place) => !except.has(place.worktreeId))
    .map((place) => ({ place, score: fit(place, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.place.lastActivityAt - a.place.lastActivityAt)
    .map((entry) => entry.place)
  const limit = query.trim() ? MAX_MATCHES : RECENT_PLACES
  return { shown: ranked.slice(0, limit), more: Math.max(0, ranked.length - limit) }
}
