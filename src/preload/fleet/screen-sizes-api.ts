import { ipcRenderer } from 'electron'
import {
  FLEET_SCREEN_SIZES_CHANNELS,
  type FleetScreenSizesApi
} from '../../shared/fleet/screen-sizes'

// Forca fork (LOCAL-278): one page at several screen widths scrolls and reloads together.

export const screenSizesApi: FleetScreenSizesApi = {
  link: (browserPageIds) => ipcRenderer.invoke(FLEET_SCREEN_SIZES_CHANNELS.link, browserPageIds),
  unlink: (browserPageIds) =>
    ipcRenderer.invoke(FLEET_SCREEN_SIZES_CHANNELS.unlink, browserPageIds),
  reload: (browserPageIds) => ipcRenderer.invoke(FLEET_SCREEN_SIZES_CHANNELS.reload, browserPageIds)
}
