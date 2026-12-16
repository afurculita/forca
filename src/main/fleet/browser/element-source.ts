import { randomUUID } from 'node:crypto'
import { app, ipcMain, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  ELEMENT_SOURCE_PICK_MARK,
  FLEET_ELEMENT_SOURCE_CHANNELS,
  parseElementSourcePick,
  type FleetElementSourcePickedEvent
} from '../../../shared/fleet/element-source'
import { isLocalPageUrl } from '../../../shared/fleet/local-pages'
import { resolveElementSourceFile } from './element-source-resolve'
import { elementSourceLookupScript, elementSourceWatchScript } from './element-source-scripts'

// Forca fork (LOCAL-267): Option+click an element on a local page. An isolated-world watcher
// marks the element; the page's own world says where it came from; the window that shows the
// page opens the file (src/renderer/src/fleet/browser/element-source/).

// A world id of our own, apart from page-errors.ts (4721), the preload world and extensions.
const WATCH_WORLD_ID = 4722
const PICK_ID = /^[0-9a-f-]{36}$/

function watchGuest(guest: WebContents): void {
  // Only the isolated world knows this, so the page cannot fake a pick.
  const nonce = randomUUID()
  guest.on('dom-ready', () => {
    if (isLocalPageUrl(guest.getURL())) {
      void guest
        .executeJavaScriptInIsolatedWorld(WATCH_WORLD_ID, [
          { code: elementSourceWatchScript(nonce) }
        ])
        .catch(() => {})
    }
  })
  guest.on('console-message', (event) => {
    if (event.level !== 'debug' || !event.message.startsWith(ELEMENT_SOURCE_PICK_MARK)) {
      return
    }
    const [pickNonce, pickId] = event.message
      .slice(ELEMENT_SOURCE_PICK_MARK.length)
      .trim()
      .split(' ')
    if (pickNonce === nonce && pickId && PICK_ID.test(pickId) && isLocalPageUrl(guest.getURL())) {
      void sendPick(guest, pickId)
    }
  })
}

async function sendPick(guest: WebContents, pickId: string): Promise<void> {
  const raw: unknown = await guest
    .executeJavaScript(elementSourceLookupScript(pickId))
    .catch(() => null)
  const browserPageId = browserManager.getTabIdForWebContentsId(guest.id)
  const host = guest.hostWebContents
  if (!browserPageId || !host || host.isDestroyed()) {
    return
  }
  const event: FleetElementSourcePickedEvent = {
    browserPageId,
    url: guest.getURL(),
    pick: parseElementSourcePick(raw) ?? { source: null, component: null, tagName: '', text: '' }
  }
  host.send(FLEET_ELEMENT_SOURCE_CHANNELS.picked, event)
}

export function installElementSourceWatch(): void {
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'webview') {
      watchGuest(contents)
    }
  })
  ipcMain.handle(
    FLEET_ELEMENT_SOURCE_CHANNELS.resolve,
    (_event, worktreePath: unknown, file: unknown) =>
      typeof worktreePath === 'string' && typeof file === 'string'
        ? resolveElementSourceFile(worktreePath, file)
        : null
  )
}
