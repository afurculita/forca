// Forca fork (FOR-424): hands forca:// and other place URLs to the window, which goes there
// (src/renderer/src/fleet/forca-url/). URLs that arrive before the window listens wait for it.
import { ipcMain } from 'electron'
import { parseForcaUrl } from '../../../shared/fleet/forca-url/forca-url-parse'
import {
  FLEET_FORCA_URL_CHANNELS,
  type ForcaUrlOpenResult
} from '../../../shared/fleet/forca-url/forca-url-ipc'
import { focusExistingWindow } from '../../startup/main-window/main-window-actions'
import { mainWindow } from '../../window/app-window-registry'
import { setForcaUrlOpener } from './forca-url-port'

/** More than this many unread links is not a person clicking; drop the oldest. */
const MAX_PENDING = 20

const pending: string[] = []
let windowListens = false

function deliver(url: string): boolean {
  const contents = mainWindow()?.webContents
  if (!windowListens || !contents || contents.isDestroyed()) {
    return false
  }
  contents.send(FLEET_FORCA_URL_CHANNELS.open, url)
  return true
}

/** Sends Forca to the place a URL names. A URL only goes somewhere; the window checks it again. */
export function openForcaUrlInApp(url: string): ForcaUrlOpenResult {
  const text = url.trim()
  if (!parseForcaUrl(text)) {
    return { ok: false, reason: 'not-a-place' }
  }
  if (!deliver(text)) {
    pending.push(text)
    pending.splice(0, Math.max(0, pending.length - MAX_PENDING))
  }
  focusExistingWindow()
  return { ok: true }
}

export function registerForcaUrlIpc(): void {
  setForcaUrlOpener(openForcaUrlInApp)
  ipcMain.handle(FLEET_FORCA_URL_CHANNELS.takePending, (event) => {
    // Why: only the main window goes to places; another window asking must not eat the queue.
    if (event.sender !== mainWindow()?.webContents) {
      return []
    }
    windowListens = true
    // Why: a reload drops the listener; links that come meanwhile wait for the next takePending.
    // Only the window's own page leaving counts: 'did-start-loading' also fires while a web page
    // tab inside the window loads, which used to stop every later link (FOR-433).
    const sender = event.sender
    const onNavigate = (
      _event: unknown,
      _url: string,
      isInPlace: boolean,
      isMainFrame: boolean
    ) => {
      if (isMainFrame && !isInPlace) {
        windowListens = false
        sender.removeListener('did-start-navigation', onNavigate)
      }
    }
    sender.on('did-start-navigation', onNavigate)
    return pending.splice(0)
  })
}

/** Test seam: forget the queue and whether a window listens. */
export function resetForcaUrlOpenForTests(): void {
  pending.splice(0)
  windowListens = false
}
