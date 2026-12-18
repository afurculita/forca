// The link window's bridge (fleet/plans/link-window.md), split out of fleet-api.ts.
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_LINK_CHANNELS as channels,
  type FleetApi,
  type FleetLinkWindowState
} from '../../shared/fleet/link-window-types'

export const fleetLinkApi: FleetApi['link'] = {
  getState: () => ipcRenderer.invoke(channels.getState),
  onState: (listener) => {
    const handler = (_event: IpcRendererEvent, state: FleetLinkWindowState): void => listener(state)
    ipcRenderer.on(channels.state, handler)
    return () => ipcRenderer.removeListener(channels.state, handler)
  },
  listWorkspaces: () => ipcRenderer.invoke(channels.listWorkspaces),
  send: (workspaceId) => ipcRenderer.invoke(channels.send, workspaceId),
  openInSystemBrowser: () => ipcRenderer.invoke(channels.openInSystemBrowser),
  copyUrl: () => ipcRenderer.invoke(channels.copyUrl),
  setPickerOpen: (open) => ipcRenderer.invoke(channels.setPickerOpen, open),
  goBack: () => ipcRenderer.invoke(channels.goBack),
  goForward: () => ipcRenderer.invoke(channels.goForward),
  reload: () => ipcRenderer.invoke(channels.reload),
  close: () => ipcRenderer.invoke(channels.close)
}
