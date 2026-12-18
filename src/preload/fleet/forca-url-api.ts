// Forca fork (FOR-424): forca:// links from other apps and `orca go` (fleet/plans/forca-urls.md).
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_FORCA_URL_CHANNELS,
  type FleetForcaUrlApi
} from '../../shared/fleet/forca-url/forca-url-ipc'

export const forcaUrlApi: FleetForcaUrlApi = {
  onOpen: (listener) => {
    const handler = (_event: IpcRendererEvent, url: string): void => listener(url)
    ipcRenderer.on(FLEET_FORCA_URL_CHANNELS.open, handler)
    return () => ipcRenderer.removeListener(FLEET_FORCA_URL_CHANNELS.open, handler)
  },
  takePending: () => ipcRenderer.invoke(FLEET_FORCA_URL_CHANNELS.takePending)
}
