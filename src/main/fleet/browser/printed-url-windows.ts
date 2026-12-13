import { BrowserWindow } from 'electron'
import { FLEET_BROWSER_CHANNELS } from '../../../shared/fleet/browser-agent-links'
import { setFleetPrintedUrlSink } from './printed-urls'

/** Sends printed URLs to every app window, where "Links from agents" picks them up. */
export function installFleetPrintedUrlWindows(): void {
  setFleetPrintedUrlSink((event) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_BROWSER_CHANNELS.printedUrl, event)
      }
    }
  })
}
