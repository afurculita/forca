// Forca fork: archived chats leave the Chats list until they do something again.

/**
 * A chat stays archived while nothing has happened in it since it was archived. Any later status
 * (it starts working, or asks you something) brings it back to the list for good.
 */
export function isChatArchived(archivedAt: number | undefined, lastActivityAt: number): boolean {
  return archivedAt !== undefined && archivedAt >= lastActivityAt
}

/** Splits the chats into the ones the list shows and the archived ones, keeping their order. */
export function splitArchived<R>(
  chats: readonly R[],
  archivedAt: (chat: R) => number | undefined,
  lastActivityAt: (chat: R) => number
): { shown: R[]; archived: R[] } {
  const shown: R[] = []
  const archived: R[] = []
  for (const chat of chats) {
    ;(isChatArchived(archivedAt(chat), lastActivityAt(chat)) ? archived : shown).push(chat)
  }
  return { shown, archived }
}

/** Archive marks whose chat did something since: they no longer hide anything. */
export function staleArchiveKeys(
  archived: Readonly<Record<string, number>>,
  lastActivityAt: ReadonlyMap<string, number>
): string[] {
  return Object.entries(archived).flatMap(([key, at]) => {
    const last = lastActivityAt.get(key)
    return last !== undefined && last > at ? [key] : []
  })
}
