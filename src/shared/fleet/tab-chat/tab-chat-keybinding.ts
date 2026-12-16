import type { KeybindingDefinition } from '../../keybindings/types'
import { platformBindings } from '../../keybindings/definitions-support'

/** Forca fork: \u2325Space opens the floating tab chat (fleet/plans/tab-chat.md). */
export const FLEET_TAB_CHAT_KEYBINDING: KeybindingDefinition = {
  id: 'fleet.tabChat',
  title: 'Ask about this tab',
  group: 'Tab Navigation',
  scope: 'tabs',
  searchKeywords: ['shortcut', 'ask', 'chat', 'ai', 'page', 'terminal', 'file', 'diff', 'floating'],
  defaultBindings: platformBindings(['Alt+Space']),
  allowInTerminal: true
}
