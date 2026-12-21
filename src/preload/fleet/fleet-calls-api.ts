// Forca fork: the Calls IPC (fleet/plans/calls.md), kept apart so fleet-api.ts stays short.
import { ipcRenderer } from 'electron'
import { FLEET_CALLS_CHANNELS, type FleetCallsApi } from '../../shared/fleet/calls/calls-config'

export const fleetCallsApi: FleetCallsApi = {
  onChanged: (listener) => {
    const handler = (): void => listener()
    ipcRenderer.on(FLEET_CALLS_CHANNELS.changed, handler)
    return () => ipcRenderer.removeListener(FLEET_CALLS_CHANNELS.changed, handler)
  }
}
