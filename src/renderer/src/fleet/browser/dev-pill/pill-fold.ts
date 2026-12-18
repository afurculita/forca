// Forca fork (fleet/plans/dev-pill.md): past three tokens, the rest fold into `+N`, so the pill
// never pushes the address out. A public link never folds away: it lets anyone in.

/** Most tokens a pill shows before the rest fold into `+N`. */
export const MAX_VISIBLE_TOKENS = 3

export function splitTokens<T extends { id: string }>(
  tokens: readonly T[]
): { shown: T[]; folded: T[] } {
  if (tokens.length <= MAX_VISIBLE_TOKENS) {
    return { shown: [...tokens], folded: [] }
  }
  const kept = tokens.filter((token) => token.id === 'public')
  const rest = tokens.filter((token) => token.id !== 'public')
  const room = MAX_VISIBLE_TOKENS - kept.length
  return { shown: [...rest.slice(0, room), ...kept], folded: rest.slice(room) }
}
