// Forca fork (FOR-432): back and forward keep the address of each place looked at, not just its tab
// (fleet/plans/forca-urls.md, step 11). A place still open is shown again; one that was closed
// opens again from its address (a chat from its session, a file, a web page, a Forca page).
import { forcaTabPageId, forcaTabPageOf } from '../page-tab/forca-page-tab'

/** One place looked at: the tab that showed it, in its workspace, and the tab's address then. */
export type Place = {
  readonly worktreeId: string
  readonly tabId: string
  readonly url: string | null
}

/** Places looked at, oldest first, and where the person is in them. */
export type PlaceHistory = { readonly entries: readonly Place[]; readonly at: number }

export const EMPTY_PLACE_HISTORY: PlaceHistory = { entries: [], at: -1 }

/** How many places a history remembers. */
const MAX_PLACES = 50

/**
 * Which page a tab's address shows, for telling a move inside one page (a Settings section, a web
 * link followed) from going to another: a Forca page by its id, anything else as "the tab".
 */
function pageOf(url: string | null): string {
  const page = url ? forcaTabPageOf(url) : null
  return page ? `forca:${forcaTabPageId(page)}` : 'tab'
}

/** True when two addresses are the same, or show the same Forca page (Settings at another section). */
export function samePage(a: string, b: string): boolean {
  return a === b || (pageOf(a) !== 'tab' && pageOf(a) === pageOf(b))
}

export function samePlaceTab(a: Place, b: Place): boolean {
  return a.worktreeId === b.worktreeId && a.tabId === b.tabId
}

/**
 * Looking at a place drops what was ahead of the current one, as a browser does. A move inside the
 * same page of the same tab only updates its address; a tab that goes from a Forca page to a web
 * page (or back) is a new place, since the webview's own back cannot hold a forca:// address.
 */
export function visitPlace(history: PlaceHistory, place: Place): PlaceHistory {
  const current = history.entries[history.at]
  if (current && samePlaceTab(current, place)) {
    if (current.url === place.url) {
      return history
    }
    if (pageOf(current.url) === pageOf(place.url)) {
      const entries = history.entries.map((entry, index) => (index === history.at ? place : entry))
      return { entries, at: history.at }
    }
  }
  const entries = [...history.entries.slice(0, history.at + 1), place].slice(-MAX_PLACES)
  return { entries, at: entries.length - 1 }
}

/** One step back (-1) or forward (1) to a place that can be shown. Null when there is none. */
export function stepPlaceHistory(
  history: PlaceHistory,
  direction: 1 | -1,
  canGo: (place: Place) => boolean
): { history: PlaceHistory; place: Place } | null {
  for (let at = history.at + direction; at >= 0 && at < history.entries.length; at += direction) {
    const place = history.entries[at]
    if (place !== undefined && canGo(place)) {
      return { history: { entries: history.entries, at }, place }
    }
  }
  return null
}
