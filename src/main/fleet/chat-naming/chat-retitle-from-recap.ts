// Forca fork: each recap summary also suggests a chat title (one model call for both). It replaces
// the chat's generated name under the same rules as the rename after a few messages.
import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { keepsAutomaticGeneration } from '../../native-chat/conversation-naming/structured-chat-automatic-generation'
import { sanitizeGeneratedConversationName } from '../../../shared/source-control/ai/generation/conversation-name-generation'
import {
  chatTitleStyleInstruction,
  shapeTitle,
  type ChatNamingConfig
} from '../../../shared/fleet/chat-naming/chat-naming-style'
import { getChatNamingConfig } from './chat-naming-config-store'
import { chatNamingFor } from './chat-naming-styled-deps'

export type LaterRenameDeps = StructuredChatNamingDeps & { getConfig?: () => ChatNamingConfig }

/** What the recap needs to suggest a title, and how to apply the one it gets back. */
export type RecapRetitle = {
  current: string
  style: string | null
  /** True when the chat got the new title. Never throws. */
  apply: (title: string) => Promise<boolean>
}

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

export function createRecapRetitle(
  deps: LaterRenameDeps
): (sessionId: string) => RecapRetitle | null {
  return (sessionId) => {
    const record = deps.getStore()?.getRecord(sessionId)
    if (!record?.conversationName || !canRenameLater(deps, record)) {
      return null
    }
    const { preset } = chatNamingFor(record, deps.getConfig ?? getChatNamingConfig)
    const current = record.conversationName
    return {
      current,
      style: chatTitleStyleInstruction(preset),
      apply: async (title) => {
        const cleaned = sanitizeGeneratedConversationName(title)
        const name = cleaned ? shapeTitle(cleaned, preset) : null
        if (!name || name === current) {
          return false
        }
        try {
          return await renameIfStill(deps, record, name)
        } catch (error) {
          deps.logger.warn('Chat re-title from recap failed', {
            scope: 'conversation-name',
            sessionId,
            error
          })
          return false
        }
      }
    }
  }
}

let prepare: ((sessionId: string) => RecapRetitle | null) | null = null

/** Called once the naming handler is built; the recap runs elsewhere and looks it up here. */
export function installRecapRetitle(deps: LaterRenameDeps): void {
  prepare = createRecapRetitle(deps)
}

/** Null when the chat should keep its name, or this host has no naming handler. */
export function prepareRecapRetitle(sessionId: string): RecapRetitle | null {
  return prepare?.(sessionId) ?? null
}
