// Forca fork: the rules for renaming a chat after its first name (chat-rename-after-turns.ts).
// Recaps never rename a chat: they see only recent work, so the title drifted to the last step.
import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { keepsAutomaticGeneration } from '../../native-chat/conversation-naming/structured-chat-automatic-generation'
import type { ChatNamingConfig } from '../../../shared/fleet/chat-naming/chat-naming-style'
import { getChatNamingConfig } from './chat-naming-config-store'
import { chatNamingFor } from './chat-naming-styled-deps'

export type LaterRenameDeps = StructuredChatNamingDeps & { getConfig?: () => ChatNamingConfig }

const contextKey = (record: AgentSessionRecord) =>
  `${record.sessionId}\0${record.providerContextBoundary?.operationId ?? ''}`

/** A chat Forca may rename on its own after its first name: automatic naming is on, the user did
 *  not name it, and it is not a bot, worker or task chat. */
export function canRenameLater(deps: LaterRenameDeps, record: AgentSessionRecord): boolean {
  const settings = deps.getSettings()
  return (
    settings.nativeChatAutoName !== false &&
    chatNamingFor(record, deps.getConfig ?? getChatNamingConfig).renameAfterTurns &&
    record.conversationName !== undefined &&
    record.conversationNameSource !== 'user' &&
    deps.isBotHomeChat?.(record) !== true &&
    deps.isWorkerChat?.(record) !== true &&
    !(!record.providerContextBoundary && deps.workerTaskTitle(record)) &&
    // Same opt-in as the first generated name: a chosen naming agent, model or Antigravity.
    keepsAutomaticGeneration(settings, record)
  )
}

/** Same check as upstream's naming: nobody renamed the chat or cleared its context meanwhile. */
export function stillNamedAs(deps: LaterRenameDeps, record: AgentSessionRecord): boolean {
  const current = deps.getStore()?.getRecord(record.sessionId)
  return (
    !!current &&
    current.conversationNameSource !== 'user' &&
    current.conversationName === record.conversationName &&
    contextKey(current) === contextKey(record)
  )
}

/** Sets a new generated name if the chat still has the name it had in `record`. */
export async function renameIfStill(
  deps: LaterRenameDeps,
  record: AgentSessionRecord,
  name: string
): Promise<boolean> {
  if (!stillNamedAs(deps, record)) {
    return false
  }
  const named = await deps
    .getStore()
    ?.compareAndSetConversationName(
      record.sessionId,
      name,
      record.conversationName ?? null,
      record.providerContextBoundary?.operationId ?? null
    )
  if (!named) {
    return false
  }
  deps.onNamed(named.location.workspaceId, named.sessionId)
  return true
}
