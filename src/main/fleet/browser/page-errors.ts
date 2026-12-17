import { app, BrowserWindow, ipcMain, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  FAILED_REQUEST_MARK,
  FAILED_REQUEST_WATCH_SCRIPT,
  FLEET_PAGE_ERROR_CHANNELS,
  classifyConsoleError,
  isLocalDevPageUrl,
  parseFailedRequest,
  type FleetConsoleError,
  type FleetFailedRequest,
  type FleetPageErrorCounts
} from '../../../shared/fleet/page-errors'
import { installPageErrorReport } from './page-error-report'
import { installBuildStatusWatch } from './build-status'
import { installPageCheck } from './page-check'

// Forca fork (LOCAL-262): counts console errors and failed requests on pages served from this
// Mac, per page load, and sends the counts to the app windows for the tab's red count.

type Counts = { console: number; requests: number }

// A page logging in a loop sends at most a few updates a second.
const SEND_EVERY_MS = 300
// A world id of our own, apart from Electron's preload world and extensions' worlds. The build
// light's script (build-status.ts, LOCAL-263) shares it.
const WATCH_WORLD_ID = 4721
const countsByWebContentsId = new Map<number, Counts>()
// The failed requests themselves, for the server log's jump to that moment (LOCAL-264).
const KEEP_FAILED_REQUESTS = 50
const failedByWebContentsId = new Map<number, FleetFailedRequest[]>()
let nextFailedRequestId = 1
// The last console errors themselves, for "Fix with agent" (LOCAL-265).
const KEEP_CONSOLE_ERRORS = 30
const MAX_CONSOLE_ERROR_CHARS = 2_000
const consoleByWebContentsId = new Map<number, FleetConsoleError[]>()
const pendingIds = new Set<number>()
let sendTimer: ReturnType<typeof setTimeout> | null = null

function toEvent(webContentsId: number): FleetPageErrorCounts | null {
  const browserPageId = browserManager.getTabIdForWebContentsId(webContentsId)
  if (!browserPageId) {
    return null
  }
  const counts = countsByWebContentsId.get(webContentsId) ?? { console: 0, requests: 0 }
  return { browserPageId, ...counts }
}

function send(): void {
  sendTimer = null
  const events = [...pendingIds]
    .map(toEvent)
    .filter((event): event is FleetPageErrorCounts => event !== null)
  pendingIds.clear()
  for (const window of BrowserWindow.getAllWindows()) {
    if (window.isDestroyed()) {
      continue
    }
    for (const event of events) {
      window.webContents.send(FLEET_PAGE_ERROR_CHANNELS.changed, event)
    }
  }
}

function changed(webContentsId: number): void {
  pendingIds.add(webContentsId)
  sendTimer ??= setTimeout(send, SEND_EVERY_MS)
}

function kindOf(event: Electron.Event<Electron.WebContentsConsoleMessageEventParams>) {
  if (event.level === 'debug') {
    return event.message.startsWith(FAILED_REQUEST_MARK) ? 'request' : null
  }
  return event.level === 'error' ? classifyConsoleError(event.message, event.sourceId) : null
}

function watchGuest(guest: WebContents): void {
  const id = guest.id
  // Chromium's own "Failed to load resource" lines reach DevTools only, so a small watcher in
  // the page reports failed requests instead.
  guest.on('dom-ready', () => {
    if (isLocalDevPageUrl(guest.getURL())) {
      void guest
        .executeJavaScriptInIsolatedWorld(WATCH_WORLD_ID, [{ code: FAILED_REQUEST_WATCH_SCRIPT }])
        .catch(() => {})
    }
  })
  guest.on('console-message', (event) => {
    if (!isLocalDevPageUrl(guest.getURL())) {
      return
    }
    const kind = kindOf(event)
    if (!kind) {
      return
    }
    const counts = countsByWebContentsId.get(id) ?? { console: 0, requests: 0 }
    countsByWebContentsId.set(id, {
      console: counts.console + (kind === 'console' ? 1 : 0),
      requests: counts.requests + (kind === 'request' ? 1 : 0)
    })
    if (kind === 'request') {
      const failed = failedByWebContentsId.get(id) ?? []
      failed.push({
        id: nextFailedRequestId++,
        at: Date.now(),
        ...parseFailedRequest(event.message, event.sourceId)
      })
      failedByWebContentsId.set(id, failed.slice(-KEEP_FAILED_REQUESTS))
    } else {
      const errors = consoleByWebContentsId.get(id) ?? []
      errors.push({
        at: Date.now(),
        text: event.message.slice(0, MAX_CONSOLE_ERROR_CHARS),
        source: event.sourceId,
        line: event.lineNumber
      })
      consoleByWebContentsId.set(id, errors.slice(-KEEP_CONSOLE_ERRORS))
    }
    changed(id)
  })
  // A new page load starts the count over; in-page navigation (a router) keeps it.
  guest.on('did-navigate', () => {
    failedByWebContentsId.delete(id)
    consoleByWebContentsId.delete(id)
    if (countsByWebContentsId.delete(id)) {
      changed(id)
    }
  })
  guest.once('destroyed', () => {
    countsByWebContentsId.delete(id)
    failedByWebContentsId.delete(id)
    consoleByWebContentsId.delete(id)
    pendingIds.delete(id)
  })
}

export function installPageErrorWatch(): void {
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'webview') {
      watchGuest(contents)
    }
  })
  ipcMain.handle(FLEET_PAGE_ERROR_CHANNELS.list, () =>
    [...countsByWebContentsId.keys()]
      .map(toEvent)
      .filter((event): event is FleetPageErrorCounts => event !== null)
  )
  ipcMain.handle(FLEET_PAGE_ERROR_CHANNELS.failedRequests, (_event, browserPageId: unknown) => {
    const id =
      typeof browserPageId === 'string' ? browserManager.getGuestWebContentsId(browserPageId) : null
    return id === null ? [] : (failedByWebContentsId.get(id) ?? [])
  })
  // For the notes on blocked requests in the count's menu (LOCAL-266).
  ipcMain.handle(FLEET_PAGE_ERROR_CHANNELS.consoleErrors, (_event, browserPageId: unknown) => {
    const id =
      typeof browserPageId === 'string' ? browserManager.getGuestWebContentsId(browserPageId) : null
    return id === null ? [] : (consoleByWebContentsId.get(id) ?? [])
  })
  installBuildStatusWatch(WATCH_WORLD_ID)
  const kept = (webContentsId: number) => ({
    consoleErrors: consoleByWebContentsId.get(webContentsId) ?? [],
    failedRequests: failedByWebContentsId.get(webContentsId) ?? []
  })
  installPageErrorReport(kept)
  // The page check after agent edits reads the same kept errors (LOCAL-268).
  installPageCheck(kept)
}
