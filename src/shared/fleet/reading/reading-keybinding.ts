import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/** Forca fork: ⌥R opens or leaves the reading view of the page on screen (fleet/plans/reading-mode.md). */
export const FLEET_READING_MODE_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.readingMode',
  title: 'Reading view',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'reading', 'reader', 'read', 'article', 'page', 'clean', 'view'],
  defaultBindings: platformBindings(['Alt+R']),
  allowInTerminal: true
}
