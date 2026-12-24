// Forca fork: WebKit tabs for streaming sites (fleet/plans/essential-sites.md, step 9).
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_WEBKIT_CHANNELS,
  type FleetWebkitApi,
  type WebkitViewState
} from '../../shared/fleet/webkit/webkit-tabs'

export const fleetWebkitApi: FleetWebkitApi = {
  available: () => ipcRenderer.invoke(FLEET_WEBKIT_CHANNELS.available),
  show: (args) => ipcRenderer.invoke(FLEET_WEBKIT_CHANNELS.show, args),
  load: (pageId, url) => ipcRenderer.send(FLEET_WEBKIT_CHANNELS.load, pageId, url),
  go: (pageId, action) => ipcRenderer.send(FLEET_WEBKIT_CHANNELS.go, pageId, action),
  focus: (pageId) => ipcRenderer.send(FLEET_WEBKIT_CHANNELS.focus, pageId),
  close: (pageId) => ipcRenderer.invoke(FLEET_WEBKIT_CHANNELS.close, pageId),
  onState: (listener) => {
    const handler = (_event: IpcRendererEvent, pageId: string, state: WebkitViewState): void =>
      listener(pageId, state)
    ipcRenderer.on(FLEET_WEBKIT_CHANNELS.state, handler)
    return () => ipcRenderer.removeListener(FLEET_WEBKIT_CHANNELS.state, handler)
  },
  onDrmRefused: (listener) => {
    const handler = (_event: IpcRendererEvent, pageId: string, url: string): void =>
      listener(pageId, url)
    ipcRenderer.on(FLEET_WEBKIT_CHANNELS.drm, handler)
    return () => ipcRenderer.removeListener(FLEET_WEBKIT_CHANNELS.drm, handler)
  }
}
