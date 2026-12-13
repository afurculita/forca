import { BrowserWindow } from 'electron'
import { FLEET_CHAT_ROOM_CHANNELS } from '../../../shared/fleet/chat-rooms/tab-owner-ids'
import { setFleetTabOwnerSink } from './tab-owner-notify'

/** Sends "this chat opened that tab" to every app window. */
export function installFleetTabOwnerWindows(): void {
  setFleetTabOwnerSink((event) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_CHAT_ROOM_CHANNELS.tabOwner, event)
      }
    }
  })
}
