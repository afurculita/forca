// Forca fork: where you stopped on X's Following timeline, for the caught-up line
// (fleet/plans/essential-sites.md, "X reading tools", FOR-457). Kept in localStorage, so it stays
// on this computer for this person. The page reports the newest post it shows ("seen"); that
// becomes the line's mark only when the next visit to home begins ("visit"), so the dots and the
// line stay put while you read.
import { create } from 'zustand'
import { createSharedLocalJson } from '../../../shared-local-json/shared-local-json'

export type XSeenMark = { id: string; at: number }

export type XSeenState = {
  /** The newest post seen by the end of the last visit: what the page marks against. */
  seen: XSeenMark | null
  /** The newest post seen so far, this visit included. */
  latest: XSeenMark | null
  /** The visit `seen` was set for ('' before the first). */
  visit: string
}

export type XSeenEvent = { type: 'seen'; id: string; at: number } | { type: 'visit'; visit: string }

const POST_ID = /^\d{1,25}$/
const VISIT = /^[a-z0-9-]{1,40}$/

/**
 * Whether post id `a` is newer than `b`. Ids are snowflakes, too big for a Number: a longer id is
 * newer, and ids of one length compare as text.
 */
export function newerPostId(a: string, b: string): boolean {
  return a.length === b.length ? a > b : a.length > b.length
}

/** The store after one message from the page. Pure, so the rule is tested on its own. */
export function nextXSeen(state: XSeenState, event: XSeenEvent): XSeenState {
  if (event.type === 'visit') {
    // A new visit: what was newest by the end of the last one becomes the mark.
    return event.visit === state.visit
      ? state
      : { seen: state.latest ?? state.seen, latest: state.latest, visit: event.visit }
  }
  const latest = state.latest
  if (!latest || newerPostId(event.id, latest.id)) {
    return { ...state, latest: { id: event.id, at: event.at } }
  }
  // An older or the same post: you were still reading then.
  return event.at > latest.at ? { ...state, latest: { id: latest.id, at: event.at } } : state
}

function parseMark(raw: unknown): XSeenMark | null {
  if (typeof raw !== 'object' || raw === null || !('id' in raw) || !('at' in raw)) {
    return null
  }
  const { id, at } = raw
  return typeof id === 'string' && POST_ID.test(id) && typeof at === 'number' && at >= 0
    ? { id, at }
    : null
}

export function parseXSeen(raw: unknown): XSeenState {
  if (typeof raw !== 'object' || raw === null) {
    return { seen: null, latest: null, visit: '' }
  }
  const visit = 'visit' in raw && typeof raw.visit === 'string' ? raw.visit : ''
  return {
    seen: 'seen' in raw ? parseMark(raw.seen) : null,
    latest: 'latest' in raw ? parseMark(raw.latest) : null,
    visit: VISIT.test(visit) ? visit : ''
  }
}

type State = XSeenState & {
  take: (event: XSeenEvent) => void
}

const shared = createSharedLocalJson({
  key: 'forca.x.seen.v1',
  parse: parseXSeen,
  delayMs: 300,
  split: (path) => path.length === 0
})

export const useXSeen = create<State>((set, get) => ({
  ...shared.load(),
  take: (event) => {
    const { seen, latest, visit } = get()
    const next = nextXSeen({ seen, latest, visit }, event)
    if (next.seen !== seen || next.latest !== latest || next.visit !== visit) {
      set(next)
      shared.save()
    }
  }
}))

shared.connect(
  () => {
    const { seen, latest, visit } = useXSeen.getState()
    return { seen, latest, visit }
  },
  (value) => useXSeen.setState(value)
)
