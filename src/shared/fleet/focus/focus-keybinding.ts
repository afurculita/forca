import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/** Forca fork: ⌥⇧⌘F opens the Focus popover (fleet/plans/focus-tools.md). ⌘⇧F is upstream's Search. */
export const FLEET_FOCUS_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.focus',
  title: 'Focus session',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'focus', 'pomodoro', 'timer', 'session', 'break', 'quiet', 'mood'],
  defaultBindings: platformBindings(['Mod+Alt+Shift+F']),
  allowInTerminal: true
}
