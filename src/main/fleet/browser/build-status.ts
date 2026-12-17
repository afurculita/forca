import { BrowserWindow, ipcMain, webContents, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  BUILD_REPORT_MARK,
  FLEET_BUILD_STATUS_CHANNELS,
  nextBuildStatus,
  parseBuildReport,
  type FleetBuildHint,
  type FleetBuildStatus,
  type FleetBuildStatusEvent
} from '../../../shared/fleet/build-status'
import { isLocalPageUrl } from '../../../shared/fleet/local-pages'
import { buildWatchScript } from './build-status-script'

// Forca fork (LOCAL-263): the build light on the dev badge. A page is watched once its badge asks
// (`follow`); from then on each load of a local page gets the listening script (build-status-script.ts)
// and its reports become one status per page, sent to the app windows. Pages nobody asked about
// cost nothing.

const hints = new Map<number, FleetBuildHint | null>()
const statuses = new Map<number, FleetBuildStatus>()

function send(webContentsId: number, status: FleetBuildStatus | null): void {
  const browserPageId = browserManager.getTabIdForWebContentsId(webContentsId)
  if (!browserPageId) {
    return
  }
  const event: FleetBuildStatusEvent = { browserPageId, status }
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(FLEET_BUILD_STATUS_CHANNELS.changed, event)
    }
  }
}

function attach(guest: WebContents, inject: () => void): void {
  const id = guest.id
  guest.on('dom-ready', inject)
  guest.on('console-message', (event) => {
    if (event.level !== 'debug' || !event.message.startsWith(BUILD_REPORT_MARK)) {
      return
    }
    const report = parseBuildReport(event.message)
    const previous = statuses.get(id) ?? null
    const next = report ? nextBuildStatus(previous, report) : previous
    if (next === previous) {
      return
    }
    if (next) {
      statuses.set(id, next)
    } else {
      statuses.delete(id)
    }
    send(id, next)
  })
  // A new page load starts over; its script reports again once it hears the server.
  guest.on('did-navigate', () => {
    if (statuses.delete(id)) {
      send(id, null)
    }
  })
  guest.once('destroyed', () => {
    hints.delete(id)
    statuses.delete(id)
  })
}

/** The page's build status now, for the page check after agent edits (LOCAL-268). */
export function currentBuildStatus(webContentsId: number): FleetBuildStatus | null {
  return statuses.get(webContentsId) ?? null
}

export function installBuildStatusWatch(worldId: number): void {
  const inject = (guest: WebContents): void => {
    if (guest.isDestroyed() || !isLocalPageUrl(guest.getURL())) {
      return
    }
    const code = buildWatchScript(hints.get(guest.id) ?? null)
    void guest.executeJavaScriptInIsolatedWorld(worldId, [{ code }]).catch(() => {})
  }
  ipcMain.handle(
    FLEET_BUILD_STATUS_CHANNELS.follow,
    (_event, browserPageId: unknown, hint: unknown): FleetBuildStatus | null => {
      const id =
        typeof browserPageId === 'string'
          ? browserManager.getGuestWebContentsId(browserPageId)
          : null
      const guest = id === null ? undefined : webContents.fromId(id)
      if (id === null || !guest || guest.isDestroyed()) {
        return null
      }
      const known = hints.has(id)
      hints.set(id, hint === 'webpack' ? 'webpack' : null)
      if (!known) {
        attach(guest, () => inject(guest))
      }
      // The script runs once per page load; a second call (a hint that arrived late) is harmless.
      inject(guest)
      return statuses.get(id) ?? null
    }
  )
}
