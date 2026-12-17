import { ipcRenderer } from 'electron'
import { FLEET_LIGHTHOUSE_CHANNELS, type FleetLighthouseApi } from '../../shared/fleet/lighthouse'

// Forca fork (LOCAL-280): Lighthouse on a local page, in a separate headless Chrome.

export const lighthouseApi: FleetLighthouseApi = {
  run: (url, preset) => ipcRenderer.invoke(FLEET_LIGHTHOUSE_CHANNELS.run, url, preset),
  cancel: () => ipcRenderer.invoke(FLEET_LIGHTHOUSE_CHANNELS.cancel),
  history: (url, preset) => ipcRenderer.invoke(FLEET_LIGHTHOUSE_CHANNELS.history, url, preset)
}
