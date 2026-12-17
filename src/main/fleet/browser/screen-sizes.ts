import { app, ipcMain, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import { isTrustedBrowserRenderer } from '../../ipc/browser/browser-renderer-trust'
import {
  FLEET_SCREEN_SIZES_CHANNELS,
  SCROLL_WATCH_SCRIPT,
  parseScrollReport,
  scrollToShareScript
} from '../../../shared/fleet/screen-sizes'
import { pageGuest } from './app-states/app-state-session'

// Forca fork (LOCAL-278): the pages of one "Screen sizes" view scroll together and reload
// together. Each page reports its scroll from an isolated world as a debug console line; main
// scrolls the others to the same share of their height. Only linked pages get the script.

const WATCH_WORLD_ID = 4731
const MAX_PAGES = 8

/** Page id → every page id in its view (itself included). */
const viewByPage = new Map<string, readonly string[]>()

function pageIdOf(guest: WebContents): string | null {
  return browserManager.getTabIdForWebContentsId(guest.id) ?? null
}

function watch(guest: WebContents): void {
  void guest
    .executeJavaScriptInIsolatedWorld(WATCH_WORLD_ID, [{ code: SCROLL_WATCH_SCRIPT }])
    .catch(() => undefined)
}

function followScroll(fromPageId: string, share: number): void {
  for (const pageId of viewByPage.get(fromPageId) ?? []) {
    const guest = pageId === fromPageId ? null : pageGuest(pageId)
    if (guest) {
      void guest
        .executeJavaScriptInIsolatedWorld(WATCH_WORLD_ID, [{ code: scrollToShareScript(share) }])
        .catch(() => undefined)
    }
  }
}

function pageIdList(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_PAGES) {
    return null
  }
  const ids = value.filter((id): id is string => typeof id === 'string' && id.length > 0)
  return ids.length === value.length ? ids : null
}

function link(pageIds: string[]): void {
  const view = Object.freeze([...new Set(pageIds)])
  for (const pageId of view) {
    viewByPage.set(pageId, view)
    const guest = pageGuest(pageId)
    if (guest && !guest.isLoadingMainFrame()) {
      watch(guest)
    }
  }
}

function unlink(pageIds: string[]): void {
  for (const pageId of pageIds) {
    viewByPage.delete(pageId)
  }
}

export function registerScreenSizesIpc(): void {
  ipcMain.handle(FLEET_SCREEN_SIZES_CHANNELS.link, (event, value: unknown) => {
    const ids = pageIdList(value)
    if (isTrustedBrowserRenderer(event.sender) && ids) {
      link(ids)
    }
  })
  ipcMain.handle(FLEET_SCREEN_SIZES_CHANNELS.unlink, (event, value: unknown) => {
    const ids = pageIdList(value)
    if (isTrustedBrowserRenderer(event.sender) && ids) {
      unlink(ids)
    }
  })
  ipcMain.handle(FLEET_SCREEN_SIZES_CHANNELS.reload, (event, value: unknown) => {
    const ids = pageIdList(value)
    if (!isTrustedBrowserRenderer(event.sender) || !ids) {
      return
    }
    for (const pageId of ids) {
      pageGuest(pageId)?.reload()
    }
  })
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'webview') {
      return
    }
    contents.on('dom-ready', () => {
      const pageId = viewByPage.size > 0 ? pageIdOf(contents) : null
      if (pageId && viewByPage.has(pageId)) {
        watch(contents)
      }
    })
    contents.on('console-message', (details) => {
      if (details.level !== 'debug' || viewByPage.size === 0) {
        return
      }
      const share = parseScrollReport(details.message)
      const pageId = share === null ? null : pageIdOf(contents)
      if (share !== null && pageId && viewByPage.has(pageId)) {
        followScroll(pageId, share)
      }
    })
  })
}
