import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_PUBLIC_LINK_CHANNELS,
  type FleetPublicLink,
  type FleetPublicLinkApi
} from '../../shared/fleet/public-link'

// Forca fork (LOCAL-282): public links through a Cloudflare quick tunnel.

export const publicLinkApi: FleetPublicLinkApi = {
  list: () => ipcRenderer.invoke(FLEET_PUBLIC_LINK_CHANNELS.list),
  findTool: () => ipcRenderer.invoke(FLEET_PUBLIC_LINK_CHANNELS.findTool),
  start: (request) => ipcRenderer.invoke(FLEET_PUBLIC_LINK_CHANNELS.start, request),
  stop: (port) => ipcRenderer.invoke(FLEET_PUBLIC_LINK_CHANNELS.stop, port),
  onChanged: (listener) => {
    const handler = (_event: IpcRendererEvent, links: FleetPublicLink[]): void => listener(links)
    ipcRenderer.on(FLEET_PUBLIC_LINK_CHANNELS.changed, handler)
    return () => ipcRenderer.removeListener(FLEET_PUBLIC_LINK_CHANNELS.changed, handler)
  }
}
