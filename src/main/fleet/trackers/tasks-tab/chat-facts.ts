// Forca fork: facts about the chats linked to tasks, from this host's agent session records, live
// chat status and saved recaps (fleet/plans/tasks-redesign.md, data change 4).
import { getStructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { StructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-host'
import { readSessionRecap } from '../../session-recap/session-recap-store'
import { chatLiveCheck } from '../tidy/tidy-chat-live'
import { botOfSession } from '../bots/session-bot'
import type { ChatFacts, ChatRunState } from '../../../../shared/fleet/trackers/chat-facts-types'
import type { AgentSessionStatusSummary } from '../../../../shared/agent-session/agent-session-wire'

type Runtime = Parameters<typeof chatLiveCheck>[0]

const iso = (ms: number | undefined): string | null =>
  typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null

const unknown = (sessionId: string): ChatFacts => ({
  sessionId,
  found: false,
  title: null,
  agent: null,
  startedAt: null,
  lastActiveAt: null,
  activeMs: null,
  state: null,
  waitingFor: null,
  open: null,
  recapLine: null,
  recapAt: null
})

function runState(
  host: StructuredAgentSessionHost,
  summary: AgentSessionStatusSummary | undefined,
  sessionId: string
): ChatRunState {
  if (summary?.status === 'attention' || summary?.awaitsAnswer) {
    return 'waiting'
  }
  if (summary?.status === 'working') {
    return 'working'
  }
  return host.reads.agentRunning(sessionId) ? 'idle' : 'stopped'
}

function waitingFor(summary: AgentSessionStatusSummary | undefined): string | null {
  if (summary?.awaitsApproval) {
    return `Approve ${summary.awaitsApproval.tool}`
  }
  return summary?.awaitsBlockingQuestion?.text ?? summary?.awaitsQuestion?.text ?? null
}

async function recapOf(sessionId: string): Promise<Pick<ChatFacts, 'recapLine' | 'recapAt'>> {
  try {
    const { summary, facts } = await readSessionRecap(sessionId)
    const line = facts?.now ?? summary?.now ?? summary?.headline ?? null
    const at = facts?.now ? facts.at : summary?.at
    return { recapLine: line?.trim() || null, recapAt: line ? iso(at) : null }
  } catch {
    return { recapLine: null, recapAt: null }
  }
}

function recordOf(host: StructuredAgentSessionHost | null, sessionId: string) {
  try {
    return host?.deps.store.getRecord(sessionId) ?? null
  } catch {
    return null
  }
}

/** One entry per id, in order; an id this host does not know comes back with `found: false`. */
export async function chatFacts(
  runtime: Runtime,
  sessionIds: readonly string[]
): Promise<ChatFacts[]> {
  const isOpen = await chatLiveCheck(runtime).catch(() => null)
  const host = getStructuredAgentSessionHost()
  return Promise.all(
    [...new Set(sessionIds)].map(async (sessionId): Promise<ChatFacts> => {
      const record = recordOf(host, sessionId)
      const recap = await recapOf(sessionId)
      if (!host || !record) {
        return { ...unknown(sessionId), ...recap }
      }
      const summary = host.readStatusSummary(sessionId)
      const state = runState(host, summary, sessionId)
      return {
        sessionId,
        found: true,
        title: record.conversationName ?? summary?.conversationName ?? null,
        agent: record.provider,
        botName: botOfSession(sessionId)?.name ?? null,
        startedAt: iso(record.createdAt),
        lastActiveAt: iso(record.lastTurn?.at ?? record.updatedAt),
        activeMs: null,
        state,
        waitingFor: state === 'waiting' ? waitingFor(summary) : null,
        open: isOpen ? isOpen(sessionId) : null,
        ...recap
      }
    })
  )
}
