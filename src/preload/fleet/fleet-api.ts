import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_LINK_CHANNELS,
  type FleetApi,
  type FleetLinkWindowState
} from '../../shared/fleet/link-window-types'

const channels = FLEET_LINK_CHANNELS

export const fleetApi: FleetApi = {
  link: {
    getState: () => ipcRenderer.invoke(channels.getState),
    onState: (listener) => {
      const handler = (_event: IpcRendererEvent, state: FleetLinkWindowState): void =>
        listener(state)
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
}
