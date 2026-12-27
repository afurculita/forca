// Forca fork: `fleetKeybindings.reload`, so `orca keybindings reload` can re-read ~/.orca/keybindings.json.
import { reloadFleetKeybindingsOnHost } from '../../../../fleet/keybindings/fleet-keybindings-port'
import { defineMethod, notShared } from '../../core'

export const FLEET_KEYBINDING_METHODS = [
  defineMethod({
    name: 'fleetKeybindings.reload',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('settings-write'),
    params: null,
    handler: () => reloadFleetKeybindingsOnHost()
  })
]
