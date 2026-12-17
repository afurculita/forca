import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'

// Forca fork (LOCAL-269): pages visited on the same local server, for the "Go to route" menu:
// this tab's own back/forward list first, then the browser history.

const MAX_VISITED = 12

export type VisitedPath = { path: string; title: string }

function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * Paths visited on the page's server (same origin), newest first, without the page's own path or
 * paths the route list already shows.
 */
export function visitedPaths(
  history: readonly Pick<BrowserHistoryEntry, 'url' | 'title' | 'lastVisitedAt'>[],
  pageUrl: string,
  shownPaths: ReadonlySet<string>
): VisitedPath[] {
  const origin = originOf(pageUrl)
  if (!origin) {
    return []
  }
  const current = new URL(pageUrl)
  const seen = new Set<string>([`${current.pathname}${current.search}`])
  const found: { path: string; title: string; at: number }[] = []
  for (const entry of history) {
    let url: URL
    try {
      url = new URL(entry.url)
    } catch {
      continue
    }
    const path = `${url.pathname}${url.search}`
    const bare = url.pathname.replace(/\/+$/, '') || '/'
    if (url.origin !== origin || seen.has(path) || shownPaths.has(bare)) {
      continue
    }
    seen.add(path)
    found.push({ path, title: entry.title, at: entry.lastVisitedAt })
  }
  return found
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_VISITED)
    .map(({ path, title }) => ({ path, title }))
}

/** The page's address with its path swapped for `path`. */
export function routeAddress(pageUrl: string, path: string): string | null {
  try {
    return new URL(path, new URL(pageUrl).origin).toString()
  } catch {
    return null
  }
}

// Above any real visit time, so the tab's own pages come first, newest first.
const TAB_RANK = Number.MAX_SAFE_INTEGER / 2

/** The tab's back/forward list (oldest first) as history rows that sort before the rest. */
export function tabHistoryRows(
  entries: readonly { url: string; title: string }[]
): Pick<BrowserHistoryEntry, 'url' | 'title' | 'lastVisitedAt'>[] {
  return entries.map((entry, index) => ({ ...entry, lastVisitedAt: TAB_RANK + index }))
}
