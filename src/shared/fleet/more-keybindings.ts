// Forca fork: more of the fork's keys, in one list so upstream's definitions file keeps a single
// seam line for them. Add new Forca keys here.
import type { KeybindingDefinition } from '../keybindings/types'
import { FLEET_FOCUS_KEYBINDING } from './focus/focus-keybinding'
import { FLEET_MINI_PLAYER_KEYBINDING } from './mini-player/mini-player-keybinding'

export const FLEET_MORE_KEYBINDINGS: readonly KeybindingDefinition[] = [
  // The Focus popover (fleet/plans/focus-tools.md).
  FLEET_FOCUS_KEYBINDING,
  // The mini player over all apps (fleet/plans/media-player.md, step 4).
  FLEET_MINI_PLAYER_KEYBINDING
]
