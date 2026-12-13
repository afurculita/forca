import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'

/** Per project scope: normalized URL → how often and when it was last visited from there. */
export type FleetVisit = { count: number; last: number }
export type FleetVisitLog = Record<string, Record<string, FleetVisit>>

export const MAX_VISITS_PER_SCOPE = 300
const DAY_MS = 24 * 60 * 60 * 1000

export function recordVisit(
  log: FleetVisitLog,
  scope: string,
  normalizedUrl: string,
  now: number
): FleetVisitLog {
  const visits = { ...log[scope] }
  const previous = visits[normalizedUrl]
  visits[normalizedUrl] = { count: (previous?.count ?? 0) + 1, last: now }
  const keys = Object.keys(visits)
  if (keys.length > MAX_VISITS_PER_SCOPE) {
    // Drop the least recently visited so the log stays small.
    const oldest = keys.sort((a, b) => (visits[a]?.last ?? 0) - (visits[b]?.last ?? 0))
    for (const key of oldest.slice(0, keys.length - MAX_VISITS_PER_SCOPE)) {
      delete visits[key]
    }
  }
  return { ...log, [scope]: visits }
}

/** Visits count more when recent: full weight for a day, then half each week. */
function projectScore(visit: FleetVisit, now: number): number {
  const ageDays = Math.max(0, now - visit.last) / DAY_MS
  return visit.count * (ageDays <= 1 ? 1 : 0.5 ** (ageDays / 7))
}

/**
 * Sites this project visits most come first; the global ranking fills the rest.
 * `globalRanking` is upstream's top-sites order, so only real sites qualify (no blank pages).
 * `rankedForProject` says whether any tile came from the project's own visits.
 */
export function rankProjectSuggestions(input: {
  visits: Readonly<Record<string, FleetVisit>> | undefined
  globalRanking: readonly BrowserHistoryEntry[]
  limit: number
  now: number
  exclude?: (entry: BrowserHistoryEntry) => boolean
}): { entries: BrowserHistoryEntry[]; rankedForProject: boolean } {
  const keep = (entry: BrowserHistoryEntry): boolean => !input.exclude?.(entry)
  const visits = input.visits ?? {}
  const byUrl = new Map(input.globalRanking.map((entry) => [entry.normalizedUrl, entry]))
  const local = Object.entries(visits)
    .map(([url, visit]) => ({ entry: byUrl.get(url), score: projectScore(visit, input.now) }))
    .filter((item): item is { entry: BrowserHistoryEntry; score: number } =>
      Boolean(item.entry && keep(item.entry))
    )
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.entry.lastVisitedAt - a.entry.lastVisitedAt ||
        a.entry.normalizedUrl.localeCompare(b.entry.normalizedUrl)
    )
    .map((item) => item.entry)
    .slice(0, input.limit)
  const seen = new Set(local.map((entry) => entry.normalizedUrl))
  const rest = input.globalRanking.filter((entry) => !seen.has(entry.normalizedUrl) && keep(entry))
  return {
    entries: [...local, ...rest].slice(0, input.limit),
    rankedForProject: local.length > 0
  }
}

export function parseVisitLog(value: unknown): FleetVisitLog {
  if (!value || typeof value !== 'object') {
    return {}
  }
  const log: FleetVisitLog = {}
  for (const [scope, visits] of Object.entries(value)) {
    if (!visits || typeof visits !== 'object') {
      continue
    }
    const clean: Record<string, FleetVisit> = {}
    for (const [url, visit] of Object.entries(visits)) {
      if (
        visit &&
        typeof visit === 'object' &&
        'count' in visit &&
        typeof visit.count === 'number' &&
        'last' in visit &&
        typeof visit.last === 'number'
      ) {
        clean[url] = { count: visit.count, last: visit.last }
      }
    }
    log[scope] = clean
  }
  return log
}
