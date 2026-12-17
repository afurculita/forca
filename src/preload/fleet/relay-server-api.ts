import { ipcRenderer } from 'electron'
import {
  FLEET_RELAY_SERVER_CHANNELS,
  type FleetRelayServerApi
} from '../../shared/fleet/relay-server'

// Forca fork (LOCAL-349): Relay through Orca's servers or our own.

export const relayServerApi: FleetRelayServerApi = {
  get: () => ipcRenderer.invoke(FLEET_RELAY_SERVER_CHANNELS.get),
  set: (choice) => ipcRenderer.invoke(FLEET_RELAY_SERVER_CHANNELS.set, choice)
}
