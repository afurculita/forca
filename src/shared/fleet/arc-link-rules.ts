import type { ArcRule, ArcRulesRead } from './link-routing'

/**
 * Forca fork (fleet/plans/link-routing.md, "Import from Arc"): reads Arc's
 * `StorableLinkRouting.json` and the space names from `StorableSidebar.json`. Arc wraps enum
 * values as `{ caseName: { _0: …, _1: … } }`; anything this reader does not know is skipped and
 * counted, never guessed.
 */

type Json = unknown

function isRecord(value: Json): value is Record<string, Json> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function record(value: Json): Record<string, Json> | null {
  return isRecord(value) ? value : null
}

function text(value: Json): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/** Arc space ids to titles: any object with an id, a title and a list of containers. */
export function arcSpaceNames(sidebar: Json): Map<string, string> {
  const names = new Map<string, string>()
  const walk = (value: Json, depth: number): void => {
    if (depth > 12) {
      return
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        walk(entry, depth + 1)
      }
      return
    }
    const object = record(value)
    if (!object) {
      return
    }
    const id = text(object.id)
    const title = text(object.title)
    if (id && title && 'containerIDs' in object) {
      names.set(id, title)
    }
    for (const entry of Object.values(object)) {
      walk(entry, depth + 1)
    }
  }
  walk(sidebar, 0)
  return names
}

function readMatch(component: Json): ArcRule['match'] | null {
  const urlMatch = record(record(record(component)?.componentType)?.urlMatch)
  const value = text(urlMatch?._1)
  const how = record(urlMatch?._0)
  if (!value || !how) {
    return null
  }
  if ('contains' in how) {
    return { kind: 'contains', value }
  }
  if ('equals' in how || 'isEqualTo' in how || 'exact' in how) {
    return { kind: 'exact', value }
  }
  return null
}

function readDestination(
  destination: Json,
  names: ReadonlyMap<string, string>
): ArcRule['destination'] | null {
  const object = record(destination)
  if (object && 'littleArc' in object) {
    return { kind: 'little-arc' }
  }
  const space = record(record(object?.space)?._0)
  if (space && 'mostRecent' in space) {
    return { kind: 'most-recent' }
  }
  const arcSpaceId = text(record(space?.space)?._0)
  return arcSpaceId
    ? { kind: 'space', arcSpaceId, arcSpaceName: names.get(arcSpaceId) ?? null }
    : null
}

export function parseArcRules(routing: Json, sidebar: Json): ArcRulesRead {
  const rules = record(routing)?.rules
  if (!Array.isArray(rules)) {
    return { found: false }
  }
  const names = arcSpaceNames(sidebar)
  const read: ArcRule[] = []
  let skipped = 0
  for (const rule of rules) {
    const components = record(rule)?.sourceComponents
    const match =
      Array.isArray(components) && components.length === 1 ? readMatch(components[0]) : null
    const destination = readDestination(record(rule)?.destination, names)
    if (match && destination) {
      read.push({ match, destination })
    } else {
      skipped += 1
    }
  }
  return { found: true, rules: read, skipped }
}
