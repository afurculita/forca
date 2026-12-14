// Forca fork: Settings > Shortcuts > Reload for `orca keybindings reload`. Same steps as the
// `keybindings:reload` IPC handler: re-read the file, send it to every window, then let plugins follow.
import type { FleetKeybindingsReloadResult } from '../../../shared/fleet/keybindings-reload'
import { broadcastKeybindingsChanged } from '../../keybindings/keybindings-broadcast'
import { mainProcessState } from '../../startup/main-process-state'

export function reloadFleetKeybindings(): FleetKeybindingsReloadResult {
  const { keybindings, pluginService } = mainProcessState.core
  if (!keybindings) {
    throw new Error('Shortcuts are not loaded yet. Try again in a moment.')
  }
  const snapshot = keybindings.reload()
  broadcastKeybindingsChanged(snapshot)
  void pluginService?.reconcileActivationState()
  return {
    path: snapshot.path,
    exists: snapshot.exists,
    overrideCount: Object.keys(snapshot.overrides).length,
    diagnostics: snapshot.diagnostics
  }
}
