// Who is saving to memory, as Orca knows it: the chat its session id names, never what the agent
// says about itself. A terminal agent has no chat, so its lines that speak for the person wait.
import { defaultAgentChatLabel } from '../../shared/agent-session/conversation-naming/agent-session-chat-label'
import type { AgentJournalRenderItem } from '../../shared/agent-session/journal/agent-session-journal-types'
import { inlineUntrusted } from '../../shared/quoted-text-fence'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { AgentMemoryCaller } from './agent-memory-service'
import { registeredAgentMemoryStore } from './agent-memory-store-registry'

export type AgentMemoryCallerContext = {
  caller: AgentMemoryCaller
  /** Where the calling chat works, which picks its project. */
  where: { workspaceId: string | null; path: string | null } | null
  /** A bot's chat: it reads its owner's memory but keeps its own. */
  bot?: boolean
}

const TERMINAL: AgentMemoryCallerContext = {
  caller: { source: 'a terminal agent', sessionId: null, personTyped: false },
  where: null
}

const PERSON: AgentMemoryCallerContext = {
  caller: { source: null, sessionId: null, personTyped: true },
  where: null
}

/** The calling chat, when `sessionId` names one this host runs; a paired device's claim counts for
 *  nothing. `person`: the call came from the person's own window or phone, not an agent's CLI. */
export async function agentMemoryCaller(
  sessionId: string | undefined,
  pairedDeviceId: string | undefined,
  person = false
): Promise<AgentMemoryCallerContext> {
  if (person && !sessionId) {
    return PERSON
  }
  const host = getStructuredAgentSessionHost()
  const record =
    sessionId && pairedDeviceId === undefined ? host?.deps.store.getConversation(sessionId) : null
  if (!host || !record) {
    return TERMINAL
  }
  const title = record.conversationName ? ` "${inlineUntrusted(record.conversationName, 60)}"` : ''
  // The label already ends in "Chat" ("Codex Chat").
  const source = `${defaultAgentChatLabel(record.provider)}${title}`
  const personTyped = await openedByPerson(host, record.sessionId)
  const bot = (registeredAgentMemoryStore()?.getBots?.() ?? []).some(
    (candidate) => candidate.folderWorkspaceId === record.location.workspaceId
  )
  return {
    caller: { source, sessionId: record.sessionId, personTyped },
    where: { workspaceId: record.location.workspaceId, path: record.launchDirectory ?? null },
    bot
  }
}

async function openedByPerson(
  host: NonNullable<ReturnType<typeof getStructuredAgentSessionHost>>,
  sessionId: string
): Promise<boolean> {
  try {
    const reads = await host.journalReads(sessionId)
    const { items } = (await reads.operationWindow({ latestTurns: 1, withoutToolOutput: true }))
      .snapshot
    return personMessage(
      items.findLast(({ body }) => body.kind === 'message' && body.role === 'user')
    )
  } catch {
    return false
  }
}

/** The person's own typed words: stamped as typed at a window or a paired device, or a card they
 *  answered. Unstamped messages (`orca agent send`, automations, older chats) never count. */
function personMessage(item: AgentJournalRenderItem | undefined): boolean {
  const body = item?.body
  if (body?.kind !== 'message' || body.from || body.memorySource || body.command) {
    return false
  }
  const typed = body.typedBy?.by === 'host' || body.typedBy?.by === 'device'
  return body.origin === 'card-answer' || (body.origin === undefined && typed)
}
