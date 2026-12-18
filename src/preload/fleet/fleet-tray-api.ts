// Forca fork: who needs you, for the menu bar menu, and what the person picked there.
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_TRAY_CHANNELS,
  type FleetTrayApi,
  type TrayCommand
} from '../../shared/fleet/tray/tray-digest'

export const fleetTrayApi: FleetTrayApi = {
  publish: (digest) => ipcRenderer.send(FLEET_TRAY_CHANNELS.digest, digest),
  onCommand: (listener) => {
    const handler = (_event: IpcRendererEvent, command: TrayCommand): void => listener(command)
    ipcRenderer.on(FLEET_TRAY_CHANNELS.command, handler)
    return () => ipcRenderer.removeListener(FLEET_TRAY_CHANNELS.command, handler)
  }
}
