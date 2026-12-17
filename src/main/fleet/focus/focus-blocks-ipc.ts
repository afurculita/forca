import { ipcMain } from 'electron'
import { FLEET_FOCUS_CHANNELS } from '../../../shared/fleet/focus/focus-notice'
import { setFocusBlockedSites } from './focus-blocks'

/** Every window sends the same list when it changes; the request gate holds while any is set. */
export function registerFocusBlocksIpc(): void {
  ipcMain.removeHandler(FLEET_FOCUS_CHANNELS.setBlockedSites)
  ipcMain.handle(FLEET_FOCUS_CHANNELS.setBlockedSites, (_event, sites: unknown): void => {
    setFocusBlockedSites(sites)
  })
}
