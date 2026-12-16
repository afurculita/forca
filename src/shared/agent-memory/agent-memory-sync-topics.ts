// Forca fork: how two machines' you/topics.json merge in a sync. The file is a JSON list of topics
// (added ones and the person's changes to starter ones), so it merges topic by topic and then field
// by field against the base (the last commit both machines share), and always comes out as valid
// JSON. When both machines changed the same field, this machine's value wins. A side whose file
// does not parse counts as no change, so a broken copy never wipes the other machine's topics.

type SavedTopic = { id: string } & Record<string, unknown>

/** The topics in `text`; [] for no file, null when it is not a list of topics. */
export function parseSavedTopics(text: string | null): SavedTopic[] | null {
  if (text === null || text.trim() === '') {
    return []
  }
  try {
    const value: unknown = JSON.parse(text)
    if (!Array.isArray(value)) {
      return null
    }
    return value.filter(
      (entry): entry is SavedTopic =>
        typeof entry === 'object' &&
        entry !== null &&
        !Array.isArray(entry) &&
        'id' in entry &&
        typeof entry.id === 'string'
    )
  } catch {
    return null
  }
}

// Key order does not make two values differ.
const canonical = (value: unknown): string =>
  JSON.stringify(value ?? null, (_key, inner: unknown) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).toSorted(([a], [b]) => a.localeCompare(b)))
      : inner
  )
const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b)

/** One value against the base: the side that changed it wins; ours when both did. */
function pick<T>(base: T | undefined, ours: T | undefined, theirs: T | undefined): T | undefined {
  if (same(ours, theirs) || same(theirs, base)) {
    return ours
  }
  if (same(ours, base)) {
    return theirs
  }
  // Both changed it, and one side removed it: keep what the other side wrote.
  return ours === undefined ? theirs : ours
}

function mergeTopic(
  base: SavedTopic | undefined,
  ours: SavedTopic | undefined,
  theirs: SavedTopic | undefined
): SavedTopic | undefined {
  if (!ours || !theirs) {
    return pick(base, ours, theirs)
  }
  const merged: Record<string, unknown> = {}
  for (const key of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
    const value = pick(base?.[key], ours[key], theirs[key])
    if (value !== undefined) {
      merged[key] = value
    }
  }
  return { ...merged, id: ours.id }
}

export function mergeTopicsText(base: string | null, ours: string, theirs: string): string {
  const mine = parseSavedTopics(ours)
  const other = parseSavedTopics(theirs)
  if (other === null) {
    return ours
  }
  if (mine === null) {
    return `${JSON.stringify(other, null, 2)}\n`
  }
  const byId = (list: readonly SavedTopic[]) => new Map(list.map((topic) => [topic.id, topic]))
  const [was, a, b] = [byId(parseSavedTopics(base) ?? []), byId(mine), byId(other)]
  const ids = [...a.keys(), ...[...b.keys()].filter((id) => !a.has(id))]
  const merged = ids.flatMap((id) => mergeTopic(was.get(id), a.get(id), b.get(id)) ?? [])
  return `${JSON.stringify(merged, null, 2)}\n`
}
