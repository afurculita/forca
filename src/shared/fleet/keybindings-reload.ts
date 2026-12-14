// Forca fork: what `fleetKeybindings.reload` returns to `orca keybindings reload`.
import type { KeybindingFileDiagnostic } from '../keybindings/types'

export type FleetKeybindingsReloadResult = {
  path: string
  /** False when the file is missing; the default shortcuts apply. */
  exists: boolean
  /** How many actions the file binds to something other than the default. */
  overrideCount: number
  diagnostics: KeybindingFileDiagnostic[]
}
