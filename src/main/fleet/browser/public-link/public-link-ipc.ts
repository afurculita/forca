import { app, BrowserWindow, ipcMain } from 'electron'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import { FLEET_PUBLIC_LINK_CHANNELS, readStartRequest } from '../../../../shared/fleet/public-link'
import {
  findCloudflared,
  killAllPublicLinks,
  publicLinks,
  setPublicLinkSink,
  startPublicLink,
  stopPublicLink
} from './public-link-tunnels'

// Forca fork (LOCAL-282): the dev badge's "Share public link…" and the address bar's Public chip.

export function registerPublicLinkIpc(): void {
  setPublicLinkSink((links) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_PUBLIC_LINK_CHANNELS.changed, links)
      }
    }
  })
  // No cloudflared may outlive Forca.
  app.once('will-quit', killAllPublicLinks)
  ipcMain.handle(FLEET_PUBLIC_LINK_CHANNELS.list, (event) =>
    isTrustedBrowserRenderer(event.sender) ? publicLinks() : []
  )
  ipcMain.handle(FLEET_PUBLIC_LINK_CHANNELS.findTool, async (event) =>
    isTrustedBrowserRenderer(event.sender) ? (await findCloudflared()) !== null : false
  )
  ipcMain.handle(FLEET_PUBLIC_LINK_CHANNELS.start, (event, value: unknown) => {
    const request = readStartRequest(value)
    if (!isTrustedBrowserRenderer(event.sender) || !request) {
      return { ok: false, reason: 'invalid' }
    }
    return startPublicLink(request)
  })
  ipcMain.handle(FLEET_PUBLIC_LINK_CHANNELS.stop, (event, port: unknown) => {
    if (isTrustedBrowserRenderer(event.sender) && typeof port === 'number') {
      stopPublicLink(port)
    }
  })
}
