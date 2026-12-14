import type { KeybindingActionId } from '../../../shared/keybindings/types'
import { toggleAgentDriveOverview } from './agent-drive/AgentDriveOverview'
import { toggleFleetChatRoomTree } from './chat-rooms/chat-room-actions'
import { openQuickChat } from './chat-rooms/quick-chat/quick-chat-launch'
import { goToFleetSpace } from './spaces/space-actions'

/**
 * Forca fork: the fork's workspace shortcuts, in one place so upstream's keydown handler keeps a
 * single seam line. True when one matched and acted; the caller then prevents the default.
 */
export function handleFleetWorkspaceShortcut(
  matchShortcut: (actionId: KeybindingActionId) => boolean
): boolean {
  return (
    // The tab tree of the chat room on screen.
    (matchShortcut('chatRoom.toggleTree') && toggleFleetChatRoomTree()) ||
    // Every page agents drive.
    (matchShortcut('fleet.agentPages') && toggleAgentDriveOverview()) ||
    // The spaces tree's filter box, or the All spaces sheet.
    (matchShortcut('fleet.goToSpace') && goToFleetSpace()) ||
    // The quick prompt for a new chat, over the chat on screen.
    (matchShortcut('fleet.quickChat') && openQuickChat())
  )
}
