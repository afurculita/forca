// Forca fork: the window sends who needs you; the menu bar menu is built again when it changes.
import { ipcMain } from 'electron'
import { FLEET_TRAY_CHANNELS, readTrayDigest } from '../../../shared/fleet/tray/tray-digest'
import { rebuildSystemTrayMenu } from '../../tray/system-tray'
import { mainWindowWebContents } from '../../window/app-window-registry'
import { setTrayDigest } from './tray-digest-store'

export function registerTrayDigestIpc(): void {
  ipcMain.on(FLEET_TRAY_CHANNELS.digest, (event, value: unknown) => {
    // Why: only the main window speaks for the person's chats.
    if (event.sender !== mainWindowWebContents()) {
      return
    }
    if (setTrayDigest(readTrayDigest(value))) {
      rebuildSystemTrayMenu()
    }
  })
}
