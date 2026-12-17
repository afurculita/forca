import { app, BrowserWindow, ipcMain, type WebContents } from 'electron'
import { browserManager } from '../../../browser/guest-lifecycle/manager/browser-manager'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import {
  FLEET_TAB_NETWORK_CHANNELS,
  NO_TAB_NETWORK,
  isTabNetworkDefault,
  parseTabNetworkChange,
  type FleetTabNetwork,
  type FleetTabNetworkEvent,
  type FleetTabNetworkResult
} from '../../../../shared/fleet/tab-network'
import { pageGuest } from '../app-states/app-state-session'
import { applyTabNetwork, hasTabNetwork } from './tab-network-guest'
import { registerTabRequestsIpc } from './tab-requests-ipc'
import { registerScreenSizesIpc } from '../screen-sizes'

// Forca fork (LOCAL-273): each browser tab's network settings, by browser page id. Kept in
// memory only, so nothing outlives the app. A page that gets a new guest (the window reloaded)
// gets its settings back at its next navigation, or when its address bar reads them.

const settingsByPage = new Map<string, FleetTabNetwork>()

function settingsOf(browserPageId: string): FleetTabNetwork {
  return settingsByPage.get(browserPageId) ?? NO_TAB_NETWORK
}

function broadcast(event: FleetTabNetworkEvent): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(FLEET_TAB_NETWORK_CHANNELS.changed, event)
    }
  }
}

/** Sends a page's settings to its current guest when that guest does not have them yet. */
function ensureApplied(guest: WebContents): void {
  if (settingsByPage.size === 0) {
    return
  }
  const browserPageId = browserManager.getTabIdForWebContentsId(guest.id)
  const settings = browserPageId ? settingsByPage.get(browserPageId) : undefined
  if (settings && !hasTabNetwork(guest, settings)) {
    void applyTabNetwork(guest, settings)
  }
}

async function setSettings(
  browserPageId: unknown,
  rawChange: unknown
): Promise<FleetTabNetworkResult> {
  const change = parseTabNetworkChange(rawChange)
  const guest = pageGuest(browserPageId)
  if (typeof browserPageId !== 'string' || !guest) {
    return { ok: false, reason: 'no-page' }
  }
  if (!change) {
    return { ok: false, reason: 'failed' }
  }
  const previous = settingsOf(browserPageId)
  const next = { ...previous, ...change }
  const outcome = await applyTabNetwork(guest, next)
  if (outcome !== 'ok') {
    return { ok: false, reason: outcome }
  }
  if (isTabNetworkDefault(next)) {
    settingsByPage.delete(browserPageId)
  } else {
    settingsByPage.set(browserPageId, next)
  }
  broadcast({ browserPageId, settings: next })
  // LOCAL-279: the page's first request and its scripts read the language at load.
  if (previous.emulation.locale !== next.emulation.locale && !guest.isDestroyed()) {
    guest.reload()
  }
  return { ok: true, settings: next }
}

export function registerTabNetworkIpc(): void {
  registerTabRequestsIpc()
  registerScreenSizesIpc()
  ipcMain.handle(FLEET_TAB_NETWORK_CHANNELS.read, (event, browserPageId: unknown) => {
    if (!isTrustedBrowserRenderer(event.sender) || typeof browserPageId !== 'string') {
      return NO_TAB_NETWORK
    }
    const guest = pageGuest(browserPageId)
    if (guest) {
      ensureApplied(guest)
    }
    return settingsOf(browserPageId)
  })
  ipcMain.handle(
    FLEET_TAB_NETWORK_CHANNELS.set,
    (event, browserPageId: unknown, change: unknown): Promise<FleetTabNetworkResult> =>
      isTrustedBrowserRenderer(event.sender)
        ? setSettings(browserPageId, change).catch(() => ({ ok: false, reason: 'failed' }))
        : Promise.resolve({ ok: false, reason: 'failed' })
  )
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'webview') {
      return
    }
    contents.on('did-start-navigation', (details) => {
      if (details.isMainFrame && !details.isSameDocument) {
        ensureApplied(contents)
      }
    })
  })
}
