// Forca fork: an action's settle waits for the fetch/XHR requests it started, so its effects
// show what the request brought back and agents stop sleeping after every click
// (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'

/** The DOM rest that ends an action's settle; matches agent-browser-action-effects' QUIET_MS. */
const DOM_QUIET_MS = 100
// Typed text often starts a search after a 300-500 ms debounce; its settle waits that out.
const TEXT_ENTRY_QUIET_MS = 450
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
  stop: () => void
}

type DebuggerMessage = (
  event: unknown,
  method: string,
  params: Record<string, unknown> | undefined,
  sessionId?: string
) => void

/**
 * Counts the page's fetch/XHR requests from its debugger, which agent-browser keeps on the
 * Network domain. Without those events the watch sees nothing and the settle is as before.
 */
export function watchRequests(guest: WebContents): RequestWatch {
  const open = new Set<string>()
  let started = 0
  let onIdle: (() => void) | null = null
  const key = (params: Record<string, unknown> | undefined, sessionId?: string): string | null =>
    typeof params?.requestId === 'string' ? `${sessionId ?? ''}:${params.requestId}` : null

  const onMessage: DebuggerMessage = (_event, method, params, sessionId) => {
    if (method === 'Network.requestWillBeSent') {
      const id = key(params, sessionId)
      // A redirect repeats requestWillBeSent under the same id.
      if (id && TRACKED_TYPES.has(String(params?.type)) && !open.has(id)) {
        open.add(id)
        started += 1
      }
    } else if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') {
      const id = key(params, sessionId)
      if (id && open.delete(id) && open.size === 0) {
        onIdle?.()
      }
    }
  }
  const dbg = guest.isDestroyed() ? null : guest.debugger
  dbg?.on('message', onMessage as (...args: unknown[]) => void)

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
    stop: () => {
      dbg?.removeListener('message', onMessage as (...args: unknown[]) => void)
    }
  }
}

export type QuietWatch = {
  /** Quiet means the action's requests answered and then the DOM rested; false past the budgets. */
  wait: (domQuiet: (quietMs: number) => Promise<boolean>) => Promise<boolean>
  stop: () => void
}

/** Watches an action's requests; after typed text the DOM must rest long enough for a debounce. */
export function watchQuiet(guest: WebContents, textEntry: boolean): QuietWatch {
  const requests = watchRequests(guest)
  const quietMs = textEntry ? TEXT_ENTRY_QUIET_MS : DOM_QUIET_MS
  return {
    wait: async (domQuiet) => {
      const deadline = Date.now() + REQUEST_BUDGET_MS
      // A request that starts while the DOM rests (a debounced search) gets another round.
      for (let round = 0; round < REQUEST_ROUNDS; round += 1) {
        if (!(await requests.idle(deadline))) {
          return false
        }
        const startedBefore = requests.started()
        const quiet = await domQuiet(quietMs)
        if (requests.started() === startedBefore) {
          return quiet
        }
      }
      return requests.pending() === 0
    },
    stop: requests.stop
  }
}
