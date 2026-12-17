import { ipcRenderer } from 'electron'
import {
  FLEET_OTHER_BROWSERS_CHANNELS,
  type FleetOtherBrowsersApi
} from '../../shared/fleet/other-browsers'

// Forca fork (LOCAL-283): open the page in another installed browser.

export const otherBrowsersApi: FleetOtherBrowsersApi = {
  list: () => ipcRenderer.invoke(FLEET_OTHER_BROWSERS_CHANNELS.list),
  open: (browserId, url) => ipcRenderer.invoke(FLEET_OTHER_BROWSERS_CHANNELS.open, browserId, url)
}
