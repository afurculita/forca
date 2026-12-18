// Forca fork: the Reddit pack's own data (fleet/plans/essential-sites.md, step 5, FOR-399): old or
// new Reddit (the person's last choice) and when each thread was visited, for the new-comment
// marks. Kept in localStorage, so it stays on this computer for this person.
import { create } from 'zustand'
import { createSharedLocalJson } from '../../../shared-local-json/shared-local-json'

export type RedditVisit = {
  /** When the visit before this one began: comments newer than this are new. */
  prev: number | null
  /** When this visit began. */
  last: number
}

export type RedditState = { old: boolean; visits: Record<string, RedditVisit> }

/** Loads within this time of the last one are the same visit, so the marks stay. */
export const REDDIT_VISIT_GAP_MS = 30 * 60 * 1000
const MAX_THREADS = 500
const THREAD = /^[a-z0-9]{3,12}$/

/** The visits after a visit to `thread` at `now`. Pure, so the rule is tested on its own. */
export function nextRedditVisits(
  visits: Record<string, RedditVisit>,
  thread: string,
  now: number
): Record<string, RedditVisit> {
  const before = visits[thread]
  const visit: RedditVisit =
    before && now - before.last < REDDIT_VISIT_GAP_MS
      ? { prev: before.prev, last: now }
      : { prev: before ? before.last : null, last: now }
  const next = { ...visits, [thread]: visit }
  const threads = Object.keys(next)
  if (threads.length > MAX_THREADS) {
    threads.sort((a, b) => next[a].last - next[b].last)
    for (const old of threads.slice(0, threads.length - MAX_THREADS)) {
      delete next[old]
    }
  }
  return next
}

/** The thread id in a Reddit address, or null. */
export function redditThreadOf(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (!/(^|\.)reddit\.com$/.test(parsed.hostname)) {
      return null
    }
    return /\/comments\/([a-z0-9]{3,12})(\/|$)/i.exec(parsed.pathname)?.[1]?.toLowerCase() ?? null
  } catch {
    return null
  }
}

function parseVisit(raw: unknown): RedditVisit | null {
  if (typeof raw !== 'object' || raw === null || !('last' in raw)) {
    return null
  }
  const prev = 'prev' in raw ? raw.prev : null
  const last = raw.last
  if (typeof last !== 'number' || last < 0) {
    return null
  }
  return { prev: typeof prev === 'number' && prev >= 0 ? prev : null, last }
}

export function parseRedditState(raw: unknown): RedditState {
  if (typeof raw !== 'object' || raw === null) {
    return { old: false, visits: {} }
  }
  const visits: Record<string, RedditVisit> = {}
  const rawVisits = 'visits' in raw ? raw.visits : null
  if (typeof rawVisits === 'object' && rawVisits !== null) {
    for (const [thread, value] of Object.entries(rawVisits)) {
      const visit = parseVisit(value)
      if (visit && THREAD.test(thread)) {
        visits[thread] = visit
      }
    }
  }
  return { old: 'old' in raw && raw.old === true, visits }
}

type State = RedditState & {
  setOld: (old: boolean) => void
  visit: (thread: string, now: number) => void
}

const shared = createSharedLocalJson({
  key: 'forca.reddit.v1',
  parse: parseRedditState,
  delayMs: 300,
  // Each thread is its own entry, so two windows reading different threads both keep theirs.
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'visits')
})

export const useReddit = create<State>((set, get) => ({
  ...shared.load(),
  setOld: (old) => {
    if (get().old !== old) {
      set({ old })
      shared.save()
    }
  },
  visit: (thread, now) => {
    if (THREAD.test(thread)) {
      set({ visits: nextRedditVisits(get().visits, thread, now) })
      shared.save()
    }
  }
}))

shared.connect(
  () => {
    const { old, visits } = useReddit.getState()
    return { old, visits }
  },
  (value) => useReddit.setState(value)
)
