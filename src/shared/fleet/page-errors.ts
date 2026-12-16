import { isLoopbackHttpUrl } from '../workspace/ports/localhost-worktree-labels'

/** IPC for the error count on local tabs (LOCAL-262). */
export const FLEET_PAGE_ERROR_CHANNELS = {
  changed: 'fleet:pageErrors:changed',
  list: 'fleet:pageErrors:list'
} as const

export type FleetPageErrorCounts = {
  browserPageId: string
  /** Console errors, uncaught exceptions included. */
  console: number
  /** Requests that failed: an HTTP error status or a network error. */
  requests: number
}

export type FleetPageErrorsApi = {
  list: () => Promise<FleetPageErrorCounts[]>
  onChanged: (listener: (counts: FleetPageErrorCounts) => void) => () => void
}

/** The line the in-page watcher logs (at debug level) for each failed request. */
export const FAILED_REQUEST_MARK = '[forca] failed request'

/**
 * Runs in an isolated world of a local page, so the page's own code never sees it. The resource
 * timing list carries each response's HTTP status; `buffered` also reports loads that finished
 * before this ran. Cross-origin responses without CORS report status 0 and are not counted.
 */
export const FAILED_REQUEST_WATCH_SCRIPT = `(() => {
  if (window.__forcaFailedRequestWatch) return
  window.__forcaFailedRequestWatch = true
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const status = entry.responseStatus || 0
      if (status >= 400 && !new URL(entry.name).pathname.endsWith('/favicon.ico')) {
        console.debug(${JSON.stringify('[forca] failed request')}, status, entry.name)
      }
    }
  }).observe({ type: 'resource', buffered: true })
})()`

/** A page served from this machine: a loopback address or a `*.localhost` name. */
export function isLocalDevPageUrl(url: string): boolean {
  if (isLoopbackHttpUrl(url)) {
    return true
  }
  try {
    const parsed = new URL(url)
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.endsWith('.localhost')
    )
  } catch {
    return false
  }
}

/**
 * Chromium reports failed loads as console errors ("Failed to load resource: … 404",
 * "net::ERR_…"), so one console listener sees both kinds. A missing favicon is left out: nearly
 * every dev server has none, and counting it would make the count always show.
 */
export function classifyConsoleError(
  message: string,
  sourceUrl: string
): 'console' | 'request' | null {
  const isRequest = /^Failed to load resource\b/.test(message) || /\bnet::ERR_/.test(message)
  if (!isRequest) {
    return 'console'
  }
  let path = ''
  try {
    path = new URL(sourceUrl).pathname
  } catch {
    // Not a URL: count it as a request anyway.
  }
  return path.endsWith('/favicon.ico') ? null : 'request'
}
