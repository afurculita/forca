// Forca fork: WebKit views for streaming tabs (fleet/plans/essential-sites.md, step 9). Each tab
// in WebKit mode gets one WKWebView over its area; the tab's Chromium guest is parked on a blank
// page meanwhile so the site never loads twice. A Chromium page refused Widevine or PlayReady is
// reported to its window, which may move the site here.
import { app, BrowserWindow, ipcMain, webContents, type WebContents } from 'electron'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import {
  FLEET_WEBKIT_CHANNELS,
  type WebkitBounds,
  type WebkitGo,
  type WebkitViewState
} from '../../../shared/fleet/webkit/webkit-tabs'

type WebkitAddon = {
  create: (contentView: Buffer, storeId: string, onState: (json: string) => void) => number
  setFrame: (id: number, x: number, y: number, width: number, height: number) => boolean
  load: (id: number, url: string) => boolean
  go: (id: number, action: WebkitGo) => boolean
  setHidden: (id: number, hidden: boolean) => boolean
  focus: (id: number) => boolean
  snapshot: (id: number, done: (dataUrl: string) => void) => boolean
  destroy: (id: number) => boolean
}

/** One sign-in store for every WebKit tab (WKWebsiteDataStore by identifier, kept on disk). */
const STORE_ID = '6f6e8a52-3c1d-4f0e-9b7a-f0bca0ebc001'
const BLANK = 'about:blank'

type WebkitTab = { viewId: number; host: WebContents }

const tabs = new Map<string, WebkitTab>()
const requireNative = createRequire(import.meta.url)
let addon: WebkitAddon | null | undefined

function isAddon(value: unknown): value is WebkitAddon {
  return (
    typeof value === 'object' &&
    value !== null &&
    ['create', 'setFrame', 'load', 'go', 'setHidden', 'focus', 'snapshot', 'destroy'].every(
      (key) => key in value && typeof Reflect.get(value, key) === 'function'
    )
  )
}

function load(): WebkitAddon | null {
  if (addon !== undefined) {
    return addon
  }
  addon = null
  if (process.platform !== 'darwin') {
    return addon
  }
  try {
    const loaded: unknown = requireNative(
      join(
        app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'out/native'),
        'forca_webkit_view.node'
      )
    )
    addon = isAddon(loaded) ? loaded : null
  } catch (error) {
    console.warn('[webkit] Could not load the WebKit view add-on:', error)
  }
  return addon
}

function parseState(json: string): WebkitViewState | null {
  try {
    const value: unknown = JSON.parse(json)
    return typeof value === 'object' && value !== null && 'url' in value
      ? (value as WebkitViewState)
      : null
  } catch {
    return null
  }
}

function closeTab(pageId: string): void {
  const tab = tabs.get(pageId)
  if (tab) {
    tabs.delete(pageId)
    load()?.destroy(tab.viewId)
  }
}

function openTab(pageId: string, host: WebContents, url: string): WebkitTab | null {
  const native = load()
  const window = BrowserWindow.fromWebContents(host)
  if (!native || !window || window.isDestroyed()) {
    return null
  }
  const viewId = native.create(window.getNativeWindowHandle(), STORE_ID, (json) => {
    const state = parseState(json)
    if (!state || host.isDestroyed() || tabs.get(pageId)?.viewId !== viewId) {
      return
    }
    if (state.event === 'open' && state.target) {
      // The same message main sends for a link opened in a new tab.
      host.send('browser:open-link-in-orca-tab', { browserPageId: pageId, url: state.target })
      return
    }
    host.send(FLEET_WEBKIT_CHANNELS.state, pageId, state)
  })
  if (!viewId) {
    return null
  }
  const tab = { viewId, host }
  tabs.set(pageId, tab)
  native.setHidden(viewId, true)
  native.load(viewId, url)
  const forget = (): void => {
    for (const [id, item] of tabs) {
      if (item.host === host) {
        closeTab(id)
      }
    }
  }
  host.once('destroyed', forget)
  window.once('closed', forget)
  void parkGuestOf(pageId)
  return tab
}

function show(
  host: WebContents,
  pageId: string,
  url: string,
  bounds: WebkitBounds | null,
  snapshot: boolean
): Promise<string | null> {
  const native = load()
  const tab = tabs.get(pageId) ?? (native ? openTab(pageId, host, url) : null)
  if (!native || !tab) {
    return Promise.resolve(null)
  }
  if (bounds) {
    const zoom = host.getZoomFactor()
    native.setFrame(
      tab.viewId,
      bounds.x * zoom,
      bounds.y * zoom,
      bounds.width * zoom,
      bounds.height * zoom
    )
    native.setHidden(tab.viewId, false)
    return Promise.resolve(null)
  }
  if (!snapshot) {
    native.setHidden(tab.viewId, true)
    return Promise.resolve(null)
  }
  // The picture is taken while the view still shows, then the view hides.
  return new Promise((resolve) => {
    const started = native.snapshot(tab.viewId, (dataUrl) => {
      native.setHidden(tab.viewId, true)
      resolve(dataUrl || null)
    })
    if (!started) {
      native.setHidden(tab.viewId, true)
      resolve(null)
    }
  })
}

/** Tab id of a browser guest, or null. Loaded on use: the browser manager is heavy. */
async function tabIdOfGuest(guest: WebContents): Promise<string | null> {
  const { browserManager } = await import('../../browser/guest-lifecycle/manager/browser-manager')
  return guest.isDestroyed() ? null : browserManager.getOwningTabIdForGuestWebContentsId(guest.id)
}

/** The guest may have started loading before the tab moved; park it now. */
async function parkGuestOf(pageId: string): Promise<void> {
  const { browserManager } = await import('../../browser/guest-lifecycle/manager/browser-manager')
  const id = browserManager.getGuestWebContentsId(pageId)
  const guest = id === null ? null : webContents.fromId(id)
  if (guest && !guest.isDestroyed() && tabs.has(pageId) && guest.getURL() !== BLANK) {
    guest.stop()
    void guest.loadURL(BLANK).catch(() => {})
  }
}

/** A tab in WebKit mode keeps its Chromium guest on a blank page. */
function parkGuests(): void {
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'webview') {
      return
    }
    const check = (url: string): void => {
      if (url === BLANK || tabs.size === 0) {
        return
      }
      void tabIdOfGuest(contents).then((pageId) => {
        if (pageId && tabs.has(pageId) && !contents.isDestroyed()) {
          contents.stop()
          void contents.loadURL(BLANK).catch(() => {})
        }
      })
    }
    contents.on('did-start-navigation', (details) => {
      if (details.isMainFrame) {
        check(details.url)
      }
    })
    // A guest that started before it was linked to its tab is known once it commits.
    contents.on('did-navigate', (_event, url) => check(url))
  })
}

export function registerWebkitTabs(): void {
  if (process.platform !== 'darwin') {
    ipcMain.handle(FLEET_WEBKIT_CHANNELS.available, () => false)
    return
  }
  parkGuests()
  ipcMain.handle(FLEET_WEBKIT_CHANNELS.available, () => load() !== null)
  ipcMain.handle(
    FLEET_WEBKIT_CHANNELS.show,
    (
      event,
      args: { pageId: string; url: string; bounds: WebkitBounds | null; snapshot?: boolean }
    ) => show(event.sender, args.pageId, args.url, args.bounds, args.snapshot === true)
  )
  ipcMain.on(FLEET_WEBKIT_CHANNELS.load, (_event, pageId: string, url: string) => {
    const tab = tabs.get(pageId)
    if (tab) {
      load()?.load(tab.viewId, url)
    }
  })
  ipcMain.on(FLEET_WEBKIT_CHANNELS.go, (_event, pageId: string, action: WebkitGo) => {
    const tab = tabs.get(pageId)
    if (tab) {
      load()?.go(tab.viewId, action)
    }
  })
  ipcMain.on(FLEET_WEBKIT_CHANNELS.focus, (_event, pageId: string) => {
    const tab = tabs.get(pageId)
    if (tab) {
      load()?.focus(tab.viewId)
    }
  })
  ipcMain.handle(FLEET_WEBKIT_CHANNELS.close, (_event, pageId: string) => closeTab(pageId))
  ipcMain.on(FLEET_WEBKIT_CHANNELS.drmRefused, (event, url: string) => {
    const guest = event.sender
    void tabIdOfGuest(guest).then((pageId) => {
      const host = guest.isDestroyed() ? null : guest.hostWebContents
      if (pageId && host && !host.isDestroyed() && !tabs.has(pageId)) {
        host.send(FLEET_WEBKIT_CHANNELS.drm, pageId, url)
      }
    })
  })
}
