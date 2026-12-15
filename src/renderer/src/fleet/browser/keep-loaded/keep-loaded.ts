// Forca fork: browser tabs the person keeps loaded. Memory Saver never frees their pages and Forca
// never pauses them (src/main/fleet/browser/page-freeze.ts).

export type KeepLoadedSaved = { kept: Record<string, true> }

export function parseKeepLoaded(raw: unknown): KeepLoadedSaved {
  const kept: Record<string, true> = {}
  const source =
    raw && typeof raw === 'object' && 'kept' in raw && raw.kept && typeof raw.kept === 'object'
      ? (raw.kept as Record<string, unknown>)
      : {}
  for (const [id, value] of Object.entries(source)) {
    if (value === true) {
      kept[id] = true
    }
  }
  return { kept }
}

export function setKept(
  kept: Record<string, true>,
  browserTabId: string,
  on: boolean
): Record<string, true> {
  if (on === Boolean(kept[browserTabId])) {
    return kept
  }
  const next = { ...kept }
  if (on) {
    next[browserTabId] = true
  } else {
    delete next[browserTabId]
  }
  return next
}

/** The page ids of the kept tabs, sorted so the same set always reads the same. */
export function keptPageIds(
  kept: Record<string, true>,
  pagesByTab: Record<string, readonly { id: string }[] | undefined>
): string[] {
  const ids: string[] = []
  for (const tabId of Object.keys(kept)) {
    for (const page of pagesByTab[tabId] ?? []) {
      ids.push(page.id)
    }
  }
  return ids.sort()
}
