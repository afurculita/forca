import { ipcMain, webContents, type WebContents } from 'electron'
import {
  FLEET_APP_STATE_CHANNELS,
  MAX_STATE_BYTES,
  localStateOrigin,
  normalizeStateName,
  type FleetAppStateFailure,
  type FleetAppStateResult,
  type FleetAppStateSummary
} from '../../../../shared/fleet/app-states'
import { browserManager } from '../../../browser/guest-lifecycle/manager/browser-manager'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import { addAppState, readAppStateData, readAppStates, removeAppState } from './app-state-store'
import {
  clearHostCookies,
  hostOfOrigin,
  readHostCookies,
  readPageStorage,
  writeCookies,
  writePageStorage
} from './app-state-session'

// Forca fork (LOCAL-270): the dev badge's "Saved app states". Only pages served from this Mac
// (local origins) can be saved or restored. Failures say what failed, never what the state holds.

const SETTLE_TIMEOUT_MS = 10_000

function pageGuest(browserPageId: unknown): WebContents | null {
  const id =
    typeof browserPageId === 'string' ? browserManager.getGuestWebContentsId(browserPageId) : null
  const guest = id === null ? null : webContents.fromId(id)
  return guest && !guest.isDestroyed() ? guest : null
}

function fail(reason: FleetAppStateFailure, origin?: string): FleetAppStateResult {
  return { ok: false, reason, origin }
}

async function saveState(browserPageId: unknown, name: unknown): Promise<FleetAppStateResult> {
  const guest = pageGuest(browserPageId)
  const origin = guest ? localStateOrigin(guest.getURL()) : null
  const stateName = normalizeStateName(name)
  if (!guest || !origin) {
    return fail('not-local')
  }
  if (!stateName) {
    return fail('no-name')
  }
  const storage = await readPageStorage(guest)
  if (!storage) {
    return fail('storage-read')
  }
  const cookies = await readHostCookies(guest.session, hostOfOrigin(origin))
  const data = { cookies, ...storage }
  if (JSON.stringify(data).length > MAX_STATE_BYTES) {
    return fail('too-big')
  }
  const state = await addAppState(
    {
      name: stateName,
      origin,
      savedAt: Date.now(),
      cookies: cookies.length,
      localItems: storage.local.length,
      sessionItems: storage.session.length
    },
    data
  )
  return { ok: true, state }
}

/** Waits for a page that is still loading, so storage is written into the page that stays. */
function settled(guest: WebContents): Promise<void> {
  if (!guest.isLoading()) {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const done = (): void => {
      clearTimeout(timer)
      guest.off('did-stop-loading', done)
      resolve()
    }
    const timer = setTimeout(done, SETTLE_TIMEOUT_MS)
    guest.once('did-stop-loading', done)
  })
}

async function restoreState(browserPageId: unknown, id: unknown): Promise<FleetAppStateResult> {
  const state =
    typeof id === 'string' ? (await readAppStates()).find((entry) => entry.id === id) : null
  if (!state) {
    return fail('gone')
  }
  const guest = pageGuest(browserPageId)
  if (guest) {
    await settled(guest)
  }
  const origin = guest && !guest.isDestroyed() ? localStateOrigin(guest.getURL()) : null
  if (!guest || !origin) {
    return fail('not-local')
  }
  // Storage belongs to one origin: it can only be written from a page on that origin.
  if (state.origin !== origin) {
    return fail('other-origin', state.origin)
  }
  const data = await readAppStateData(state.id)
  if (!data) {
    return fail('gone')
  }
  const host = hostOfOrigin(origin)
  await clearHostCookies(guest.session, host)
  await writeCookies(guest.session, data.cookies, Date.now() / 1000)
  if (!(await writePageStorage(guest, data))) {
    return fail('storage-write')
  }
  guest.reload()
  return { ok: true, state }
}

export function registerAppStateIpc(): void {
  ipcMain.handle(
    FLEET_APP_STATE_CHANNELS.list,
    async (event, pageUrl: unknown): Promise<FleetAppStateSummary[]> => {
      const origin = typeof pageUrl === 'string' ? localStateOrigin(pageUrl) : null
      if (!isTrustedBrowserRenderer(event.sender) || !origin) {
        return []
      }
      return (await readAppStates())
        .filter((state) => state.origin === origin)
        .sort((a, b) => b.savedAt - a.savedAt)
    }
  )
  ipcMain.handle(FLEET_APP_STATE_CHANNELS.save, (event, browserPageId: unknown, name: unknown) =>
    isTrustedBrowserRenderer(event.sender)
      ? saveState(browserPageId, name).catch(() => fail('failed'))
      : fail('failed')
  )
  ipcMain.handle(FLEET_APP_STATE_CHANNELS.restore, (event, browserPageId: unknown, id: unknown) =>
    isTrustedBrowserRenderer(event.sender)
      ? restoreState(browserPageId, id).catch(() => fail('failed'))
      : fail('failed')
  )
  ipcMain.handle(FLEET_APP_STATE_CHANNELS.remove, (event, id: unknown) =>
    isTrustedBrowserRenderer(event.sender) && typeof id === 'string'
      ? removeAppState(id).catch(() => false)
      : false
  )
}
