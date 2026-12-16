// Forca fork: an action's settle waits for the fetch/XHR requests it started, so its effects
// show what the request brought back and agents stop sleeping after every click
// (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'
import { isRecord } from '../../../../shared/agent-status/child-work/agent-status-child-work-value-guards'
import { changeProbe } from './agent-browser-page-change-probe'
import type { AxTreePrefetch } from '../../cdp/debugger/cdp-ax-tree-read'

/** The DOM rest that ends an action's settle. Frameworks render within a task or two of the event. */
const DOM_QUIET_MS = 50
// Text typed into a search field often starts a search after a 300-500 ms debounce; wait that out.
const SEARCH_ENTRY_QUIET_MS = 450
/** The fetch/XHR requests an action starts get this long to answer. */
const REQUEST_BUDGET_MS = 3_000
const REQUEST_ROUNDS = 3

/** Data requests a page makes for itself; documents, scripts, images and streams never block. */
const TRACKED_TYPES = new Set(['XHR', 'Fetch'])

export type RequestWatch = {
  /** Requests seen starting since the watch began. */
  started: () => number
  /** Of those, the ones not finished yet. */
  pending: () => number
  /** Resolves true once none is pending, false at the deadline. */
  idle: (deadline: number) => Promise<boolean>
  /** Resolves when the next request starts. */
  nextStart: () => Promise<void>
  stop: () => void
}

/**
 * Counts the page's fetch/XHR requests from its debugger, which agent-browser keeps on the
 * Network domain. Without those events the watch sees nothing and the settle is as before.
 */
export function watchRequests(guest: WebContents): RequestWatch {
  const open = new Set<string>()
  let started = 0
  let onIdle: (() => void) | null = null
  const onStart = new Set<() => void>()
  const key = (params: unknown, sessionId: string): string | null =>
    isRecord(params) && typeof params.requestId === 'string'
      ? `${sessionId}:${params.requestId}`
      : null

  const onMessage = (
    _event: Electron.Event,
    method: string,
    params: unknown,
    sessionId: string
  ): void => {
    if (method === 'Network.requestWillBeSent') {
      const id = key(params, sessionId)
      const type = isRecord(params) ? params.type : undefined
      // A redirect repeats requestWillBeSent under the same id.
      if (id && typeof type === 'string' && TRACKED_TYPES.has(type) && !open.has(id)) {
        open.add(id)
        started += 1
        for (const resolve of onStart) {
          resolve()
        }
        onStart.clear()
      }
    } else if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') {
      const id = key(params, sessionId)
      if (id && open.delete(id) && open.size === 0) {
        onIdle?.()
      }
    }
  }
  const dbg = guest.isDestroyed() ? null : guest.debugger
  dbg?.on('message', onMessage)

  return {
    started: () => started,
    pending: () => open.size,
    idle: (deadline) =>
      new Promise((resolve) => {
        if (open.size === 0) {
          resolve(true)
          return
        }
        const finish = (settled: boolean): void => {
          clearTimeout(timer)
          onIdle = null
          resolve(settled)
        }
        const timer = setTimeout(() => finish(false), Math.max(0, deadline - Date.now()))
        onIdle = () => finish(true)
      }),
    nextStart: () => new Promise((resolve) => onStart.add(resolve)),
    stop: () => {
      onStart.clear()
      dbg?.removeListener('message', onMessage)
    }
  }
}

export type QuietWatch = {
  /** Notes the page right before the action, for unchanged(). */
  arm: () => Promise<void>
  /** Quiet means the action's requests answered and then the DOM rested; false past the budgets. */
  wait: (domQuiet: (quietMs: number) => Promise<boolean>) => Promise<boolean>
  /** True only when the page provably shows what it showed before the action. */
  unchanged: () => Promise<boolean>
  stop: () => void
}

export type QuietWatchHooks = {
  /** Keeps a hidden page drawing frames; returns the release. */
  holdPaint?: () => () => void
  /**
   * Starts the page read while the DOM rests, so a changed page is read by the time the rest
   * ends. The read is used only if the page did not change again meanwhile.
   */
  prefetchRead?: () => AxTreePrefetch | undefined
}

/** Watches an action's requests; text typed into a search field rests long enough for a debounce. */
export function watchQuiet(
  guest: WebContents,
  textEntry: boolean,
  { holdPaint, prefetchRead }: QuietWatchHooks = {}
): QuietWatch {
  // A hidden page draws about one frame a second, and the helper's input checks wait on frames.
  const releasePaint = holdPaint?.() ?? (() => {})
  const requests = watchRequests(guest)
  const probe = changeProbe(guest)
  let prefetch: AxTreePrefetch | undefined
  let marking: Promise<void> = Promise.resolve()
  let marks = 0
  // The mark reaches the page before the rest that follows it, and the fetch begins after the mark.
  const readAhead = (): void => {
    prefetch?.drop()
    prefetch = undefined
    marks += 1
    const mark = marks
    if (prefetchRead) {
      marking = probe
        .mark()
        .then((marked) => {
          // A later mark replaced this one in the page.
          if (marked && mark === marks) {
            prefetch = prefetchRead()
          }
        })
        .catch(() => undefined)
    }
  }
  return {
    arm: probe.arm,
    wait: async (domQuiet) => {
      const deadline = Date.now() + REQUEST_BUDGET_MS
      let quietMs = textEntry && (await probe.searchField()) ? SEARCH_ENTRY_QUIET_MS : DOM_QUIET_MS
      // A request that starts while the DOM rests (a debounced search) ends that rest and gets
      // another round; the debounce is then over, so later rounds rest briefly.
      for (let round = 0; round < REQUEST_ROUNDS; round += 1) {
        if (!(await requests.idle(deadline))) {
          return false
        }
        const startedBefore = requests.started()
        // A debounce wait expects the page to change again, so nothing is read ahead of it.
        if (quietMs === DOM_QUIET_MS) {
          readAhead()
        }
        const quiet = await Promise.race([
          domQuiet(quietMs),
          requests.nextStart().then(() => false)
        ])
        if (requests.started() === startedBefore) {
          return quiet
        }
        quietMs = DOM_QUIET_MS
      }
      return requests.pending() === 0
    },
    unchanged: async () => {
      await marking
      const change = await probe.read()
      if (change === 'marked') {
        prefetch?.use()
      } else {
        prefetch?.drop()
      }
      return change === 'unchanged'
    },
    stop: () => {
      void marking.then(() => prefetch?.drop())
      releasePaint()
      requests.stop()
    }
  }
}
