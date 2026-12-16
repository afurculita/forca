import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/**
 * Forca fork: ⌘J folds and unfolds the bottom pane of the room on screen, and adds one when there
 * is none (fleet/plans/shared-tabs.md, step 6). Outside a room the key does nothing of ours.
 */
export const FLEET_ROOM_BOTTOM_PANE_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.roomBottomPane',
  title: 'Show or hide the room’s bottom pane',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'room', 'bottom', 'pane', 'panel', 'terminal', 'fold', 'toggle'],
  defaultBindings: platformBindings(['Mod+J']),
  allowInTerminal: true
}
