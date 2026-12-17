import { isLocalPageUrl } from './local-pages'
import type { FleetPageCheckApi } from './page-check'

/** IPC for the error count on local tabs (LOCAL-262). */
export const FLEET_PAGE_ERROR_CHANNELS = {
  changed: 'fleet:pageErrors:changed',
  list: 'fleet:pageErrors:list',
  failedRequests: 'fleet:pageErrors:failedRequests',
  report: 'fleet:pageErrors:report',
  consoleErrors: 'fleet:pageErrors:consoleErrors'
} as const

export type FleetPageErrorCounts = {
  browserPageId: string
  /** Console errors, uncaught exceptions included. */
  console: number
  /** Requests that failed: an HTTP error status or a network error. */
  requests: number
}

/** One failed request on a local page, for the server log's "jump to that moment" (LOCAL-264). */
export type FleetFailedRequest = {
  /** Unique within this run of the app. */
  id: number
  /** When the page reported it, in ms since epoch. */
  at: number
  /** The HTTP status, or null for a network error. */
  status: number | null
  url: string
}

/** One console error on a local page, for "Fix with agent" (LOCAL-265). */
export type FleetConsoleError = {
  /** When the page logged it, in ms since epoch. */
  at: number
  /** The message, cut short when very long. */
  text: string
  /** The script that logged it; empty when unknown. */
  source: string
  line: number
}

/** What "Fix with agent" hands over about a page (LOCAL-265). */
export type FleetPageErrorReport = {
  url: string
  title: string
  /** The page's last console errors since it loaded, oldest first. */
  consoleErrors: FleetConsoleError[]
  failedRequests: FleetFailedRequest[]
  /** A PNG of the page as it looks now; null when it could not be taken. */
  screenshotPath: string | null
}

export type FleetPageErrorsApi = {
  list: () => Promise<FleetPageErrorCounts[]>
  /** The page's failed requests since it last loaded, oldest first. */
  failedRequests: (browserPageId: string) => Promise<FleetFailedRequest[]>
  /** The page's last console errors since it loaded, oldest first (LOCAL-266). */
  consoleErrors: (browserPageId: string) => Promise<FleetConsoleError[]>
  /** Errors, failed requests and a screenshot of the page; null when the page is gone. */
  report: (browserPageId: string) => Promise<FleetPageErrorReport | null>
  onChanged: (listener: (counts: FleetPageErrorCounts) => void) => () => void
  /** The page check after an agent's turn that changed files (LOCAL-268). */
  check: FleetPageCheckApi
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

/** A local environment: loopback, `*.localhost` or `*.local` (shared/fleet/local-pages.ts). */
export function isLocalDevPageUrl(url: string): boolean {
  return isLocalPageUrl(url)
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

/**
 * Status and address of a failed request, from the in-page watcher's line
 * (`[forca] failed request 404 http://…`) or Chromium's own console error.
 */
export function parseFailedRequest(
  message: string,
  sourceUrl: string
): { status: number | null; url: string } {
  const watched = /^\[forca\] failed request (\d+) (\S+)/.exec(message)
  if (watched) {
    return { status: Number(watched[1]), url: watched[2] ?? sourceUrl }
  }
  const status = /status of (\d{3})\b/.exec(message)
  return { status: status ? Number(status[1]) : null, url: sourceUrl }
}
