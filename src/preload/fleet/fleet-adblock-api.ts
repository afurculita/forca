// Forca fork: the ad blocker's settings and blocked counts (fleet/plans/adblock.md).
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_ADBLOCK_CHANNELS,
  type FleetAdblockApi
} from '../../shared/fleet/adblock/adblock-types'

export const fleetAdblockApi: FleetAdblockApi = {
  state: () => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.state),
  update: (change) => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.update, change),
  setSite: (pageUrl, on) => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.site, pageUrl, on),
  updateLists: () => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.updateLists),
  counts: (webContentsIds) => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.counts, webContentsIds),
  cleanLink: (url) => ipcRenderer.invoke(FLEET_ADBLOCK_CHANNELS.cleanLink, url),
  onChanged: (listener) => {
    const handler = (): void => listener()
    ipcRenderer.on(FLEET_ADBLOCK_CHANNELS.changed, handler)
    return () => ipcRenderer.removeListener(FLEET_ADBLOCK_CHANNELS.changed, handler)
  },
  onCount: (listener) => {
    const handler = (_event: IpcRendererEvent, counts: Record<number, number>): void =>
      listener(counts)
    ipcRenderer.on(FLEET_ADBLOCK_CHANNELS.countChanged, handler)
    return () => ipcRenderer.removeListener(FLEET_ADBLOCK_CHANNELS.countChanged, handler)
  }
}
