// Forca fork (fleet/plans/dev-pill.md): past three tokens, the rest fold into `+N`, so the pill
// never pushes the address out. A public link never folds away: it lets anyone in. In a narrow
// address bar (a split pane) the tokens fold first, then the pill shrinks to the dot and counts.

/** Most tokens a pill shows before the rest fold into `+N`. */
export const MAX_VISIBLE_TOKENS = 3

/**
 * How much room the address bar leaves the pill:
 * - `full`: everything;
 * - `tight`: tokens fold into `+N`;
 * - `narrow`: also only the dot, the counts and icons (`● ⚠3 +2`).
 */
export type PillRoom = 'full' | 'tight' | 'narrow'

/** Address bars narrower than this fold every token. */
export const TIGHT_FIELD_WIDTH = 560
/** Address bars narrower than this show only the dot and the counts. */
export const NARROW_FIELD_WIDTH = 400

/** The pill's room for an address field `width` pixels wide. */
export function pillRoomFor(width: number): PillRoom {
  if (width < NARROW_FIELD_WIDTH) {
    return 'narrow'
  }
  return width < TIGHT_FIELD_WIDTH ? 'tight' : 'full'
}

export function splitTokens<T extends { id: string }>(
  tokens: readonly T[],
  room: PillRoom = 'full'
): { shown: T[]; folded: T[] } {
  const max = room === 'full' ? MAX_VISIBLE_TOKENS : 0
  if (tokens.length <= max) {
    return { shown: [...tokens], folded: [] }
  }
  const kept = tokens.filter((token) => token.id === 'public')
  const rest = tokens.filter((token) => token.id !== 'public')
  const space = Math.max(0, max - kept.length)
  return { shown: [...rest.slice(0, space), ...kept], folded: rest.slice(space) }
}
