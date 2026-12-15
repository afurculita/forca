import { ipcMain } from 'electron'
import { FLEET_PAGE_FREEZE_CHANNELS } from '../../../shared/fleet/browser-page-freeze'
import { setFleetKeptLoadedPages } from './page-freeze'

export function registerPageFreezeIpc(): void {
  ipcMain.removeAllListeners(FLEET_PAGE_FREEZE_CHANNELS.setKeptLoaded)
  ipcMain.on(FLEET_PAGE_FREEZE_CHANNELS.setKeptLoaded, (_event, pageIds: unknown) => {
    if (Array.isArray(pageIds) && pageIds.every((id) => typeof id === 'string')) {
      setFleetKeptLoadedPages(pageIds)
    }
  })
}
