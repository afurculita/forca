// Forca fork: the chat.retitle shortcut's entry in upstream's shortcut table.
import type { KeybindingActionId } from '../../../../shared/keybindings/types'
import { activeChatToRetitle, retitleChat } from './retitle-chat'

/** Re-titles the active chat tab; `ready` is false outside the workspace view. */
export function chatRetitleCommand(
  ready: boolean,
  activeWorktreeId: string | null,
  claim: (actionId: KeybindingActionId, run: () => void) => boolean
): [KeybindingActionId, () => boolean] {
  return [
    'chat.retitle',
    () => {
      const chat = ready ? activeChatToRetitle(activeWorktreeId) : null
      return chat ? claim('chat.retitle', () => void retitleChat(chat.sessionId, chat.host)) : false
    }
  ]
}
