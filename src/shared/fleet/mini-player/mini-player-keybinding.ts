import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/**
 * Forca fork: ⌥⇧⌘P opens the mini player over all apps for what plays, or closes it
 * (fleet/plans/media-player.md, step 4). ⌥⌘P is upstream's "collapse all projects".
 */
export const FLEET_MINI_PLAYER_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.miniPlayer',
  title: 'Mini player',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'mini', 'player', 'video', 'music', 'picture', 'pip', 'float'],
  defaultBindings: platformBindings(['Mod+Alt+Shift+P']),
  allowInTerminal: true
}
