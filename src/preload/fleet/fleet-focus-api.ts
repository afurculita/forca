// Forca fork: the Focus IPC (fleet/plans/focus-tools.md), kept apart so fleet-api.ts stays short.
import { ipcRenderer } from 'electron'
import { FLEET_FOCUS_CHANNELS, type FleetFocusApi } from '../../shared/fleet/focus/focus-notice'

export const fleetFocusApi: FleetFocusApi = {
  notifyEnded: (notice) => ipcRenderer.invoke(FLEET_FOCUS_CHANNELS.notifyEnded, notice),
  setBlockedSites: (sites) => ipcRenderer.invoke(FLEET_FOCUS_CHANNELS.setBlockedSites, sites)
}
