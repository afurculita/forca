import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/**
 * Forca fork: ⌥D opens the dev panel of the browser tab on screen (fleet/plans/dev-pill.md, step 4).
 * Not in terminals: there ⌥D is the shell's "delete word forward".
 */
export const FLEET_DEV_PANEL_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.devPanel',
  title: 'Dev panel',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'dev', 'developer', 'server', 'local', 'tools', 'panel', 'pill'],
  defaultBindings: platformBindings(['Alt+D'])
}
