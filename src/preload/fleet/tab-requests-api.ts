import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_TAB_REQUESTS_CHANNELS,
  type FleetTabRequestsApi
} from '../../shared/fleet/tab-requests'

// Forca fork (LOCAL-274, LOCAL-275): a tab's recent requests, for its Requests dialog.

export const tabRequestsApi: FleetTabRequestsApi = {
  start: (browserPageId) => ipcRenderer.invoke(FLEET_TAB_REQUESTS_CHANNELS.start, browserPageId),
  stop: (browserPageId) => ipcRenderer.invoke(FLEET_TAB_REQUESTS_CHANNELS.stop, browserPageId),
  list: (browserPageId) => ipcRenderer.invoke(FLEET_TAB_REQUESTS_CHANNELS.list, browserPageId),
  detail: (browserPageId, requestId) =>
    ipcRenderer.invoke(FLEET_TAB_REQUESTS_CHANNELS.detail, browserPageId, requestId),
  responseBody: (browserPageId, requestId) =>
    ipcRenderer.invoke(FLEET_TAB_REQUESTS_CHANNELS.responseBody, browserPageId, requestId),
  onChanged: (listener) => {
    const handler = (_event: IpcRendererEvent, browserPageId: string): void =>
      listener(browserPageId)
    ipcRenderer.on(FLEET_TAB_REQUESTS_CHANNELS.changed, handler)
    return () => ipcRenderer.removeListener(FLEET_TAB_REQUESTS_CHANNELS.changed, handler)
  }
}
