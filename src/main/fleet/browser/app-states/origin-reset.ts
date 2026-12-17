import { ipcMain } from 'electron'
import {
  FLEET_APP_STATE_CHANNELS,
  localStateOrigin,
  type FleetOriginResetResult
} from '../../../../shared/fleet/app-states'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import { clearHostCookies, hostOfOrigin, pageGuest, writePageStorage } from './app-state-session'

// Forca fork (LOCAL-272): the dev badge's "Reset this site": clears one local origin's cache,
// service workers and storage (and its host's cookies, unless kept), in the page's own session
// only, then reloads the page. Other sites and other containers are never touched.

async function resetOrigin(
  browserPageId: unknown,
  keepCookies: boolean
): Promise<FleetOriginResetResult> {
  const guest = pageGuest(browserPageId)
  const origin = guest ? localStateOrigin(guest.getURL()) : null
  if (!guest || !origin) {
    return { ok: false, reason: 'not-local' }
  }
  // The open page holds its storage in memory too: empty it there first, so it cannot write the
  // old values back. sessionStorage lives only in the page, so this is the one way to clear it.
  await writePageStorage(guest, { local: [], session: [] })
  await guest.session.clearData({
    dataTypes: [
      'backgroundFetch',
      'cache',
      'fileSystems',
      'indexedDB',
      'localStorage',
      'serviceWorkers',
      'webSQL'
    ],
    origins: [origin]
  })
  // clearData would widen cookies to the whole registrable domain: clear this host's only.
  if (!keepCookies) {
    await clearHostCookies(guest.session, hostOfOrigin(origin))
  }
  guest.reloadIgnoringCache()
  return { ok: true }
}

export function registerOriginResetIpc(): void {
  ipcMain.handle(
    FLEET_APP_STATE_CHANNELS.reset,
    (event, browserPageId: unknown, keepCookies: unknown): Promise<FleetOriginResetResult> =>
      isTrustedBrowserRenderer(event.sender)
        ? resetOrigin(browserPageId, keepCookies === true).catch((): FleetOriginResetResult => ({
            ok: false,
            reason: 'failed'
          }))
        : Promise.resolve({ ok: false, reason: 'failed' })
  )
}
