// Forca fork: the runtime's way to reach the desktop's shortcuts. The desktop fills it in at start
// (installFleet); the runtime never imports Electron, and a headless server leaves it empty.
import type { FleetKeybindingsReloadResult } from '../../../shared/fleet/keybindings-reload'
import { InvalidArgumentError } from '../../runtime/rpc/rpc-argument-errors'

let reloader: (() => FleetKeybindingsReloadResult) | null = null

export function setFleetKeybindingsReloader(reload: () => FleetKeybindingsReloadResult): void {
  reloader = reload
}

export function reloadFleetKeybindingsOnHost(): FleetKeybindingsReloadResult {
  if (!reloader) {
    throw new InvalidArgumentError('This Orca host has no shortcuts. Run it on the desktop app.')
  }
  return reloader()
}
