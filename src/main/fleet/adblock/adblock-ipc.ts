// Forca fork: the ad blocker's settings and blocked counts for the renderer (the address-bar shield
// and Settings › Browser › Ad blocking).
import { app, BrowserWindow, ipcMain } from 'electron'
import {
  adblockHostOf,
  adblockOffSiteFor,
  FLEET_ADBLOCK_CHANNELS as CHANNELS,
  type AdblockSettings
} from '../../../shared/fleet/adblock/adblock-types'
import {
  adblockCount,
  cleanAdblockLink,
  forgetAdblockCount,
  onAdblockCount
} from './adblock-requests'
import {
  adblockState,
  applyAdblockSettings,
  onAdblockChanged,
  startAdblock,
  updateAdblockLists
} from './adblock-service'
import { readAdblockSettings } from './adblock-settings-store'
import { registerAdblockPageIpc, syncAdblockSessionHolds } from './adblock-session'

const COUNT_PUSH_MS = 250

function broadcast(channel: string, payload?: unknown): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(channel, payload)
    }
  }
}

function applyChange(change: Partial<AdblockSettings>): void {
  applyAdblockSettings(change)
  syncAdblockSessionHolds()
}

/** Blocking on or off for the page's site. Turning it on removes the entry that covers the site. */
function setSite(pageUrl: string, on: boolean): void {
  const host = adblockHostOf(pageUrl)
  if (!host) {
    return
  }
  const offSites = readAdblockSettings().offSites
  if (on) {
    const covering = adblockOffSiteFor(host, offSites)
    applyChange({ offSites: offSites.filter((site) => site !== covering) })
  } else if (!adblockOffSiteFor(host, offSites)) {
    applyChange({ offSites: [...offSites, host.replace(/^www\./, '')] })
  }
}

function pushCounts(): void {
  let pending: Record<number, number> | null = null
  onAdblockCount((webContentsId, count) => {
    if (!pending) {
      pending = {}
      setTimeout(() => {
        broadcast(CHANNELS.countChanged, pending)
        pending = null
      }, COUNT_PUSH_MS)
    }
    pending[webContentsId] = count
  })
  app.on('web-contents-created', (_event, contents) => {
    const id = contents.id
    contents.once('destroyed', () => forgetAdblockCount(id))
  })
}

export function registerAdblock(): void {
  registerAdblockPageIpc()
  for (const channel of [
    CHANNELS.state,
    CHANNELS.update,
    CHANNELS.site,
    CHANNELS.updateLists,
    CHANNELS.counts,
    CHANNELS.cleanLink
  ]) {
    ipcMain.removeHandler(channel)
  }
  ipcMain.handle(CHANNELS.state, () => adblockState())
  ipcMain.handle(CHANNELS.update, (_event, change: unknown) => {
    if (change && typeof change === 'object') {
      applyChange(change as Partial<AdblockSettings>)
    }
    return adblockState()
  })
  ipcMain.handle(CHANNELS.site, (_event, pageUrl: unknown, on: unknown) => {
    if (typeof pageUrl === 'string' && typeof on === 'boolean') {
      setSite(pageUrl, on)
    }
    return adblockState()
  })
  ipcMain.handle(CHANNELS.updateLists, async () => {
    await updateAdblockLists(true)
    return adblockState()
  })
  ipcMain.handle(CHANNELS.counts, (_event, ids: unknown) => {
    const counts: Record<number, number> = {}
    if (Array.isArray(ids)) {
      for (const id of ids) {
        if (typeof id === 'number') {
          counts[id] = adblockCount(id)
        }
      }
    }
    return counts
  })
  ipcMain.handle(CHANNELS.cleanLink, (_event, url: unknown) =>
    typeof url === 'string' ? cleanAdblockLink(url) : ''
  )
  onAdblockChanged(() => broadcast(CHANNELS.changed))
  pushCounts()
  void startAdblock()
}
