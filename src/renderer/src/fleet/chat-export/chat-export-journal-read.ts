import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import { supportsStructuredAgentSessionItemDetail } from '@/runtime/native-chat/host-capabilities/structured-agent-session-host-support'
import { readStructuredAgentSessionItem } from '@/runtime/native-chat/journal/structured-agent-session-journal-reads'
import {
  AGENT_SESSION_HISTORY_MAX_LIMIT,
  type AgentSessionHistoryResult
} from '../../../../shared/agent-session/agent-session-wire'
import type { AgentJournalRenderItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'

/**
 * Every row of a chat's journal, read page by page from the host that keeps it. The chat view
 * holds only its loaded window, so an export reads the whole history itself.
 */
export async function readWholeChatJournal(
  target: RuntimeClientTarget,
  sessionId: string
): Promise<AgentJournalRenderItem[]> {
  const pages: AgentJournalRenderItem[][] = []
  let history = await callStructuredAgentSession<AgentSessionHistoryResult>(
    target,
    'agentSession.history',
    { sessionId, direction: 'tail', limit: AGENT_SESSION_HISTORY_MAX_LIMIT }
  )
  for (;;) {
    if (!history.ok) {
      throw new Error('The chat history could not be read.')
    }
    pages.push(history.page.items)
    const oldest = history.page.window.oldest
    if (!history.page.hasOlder || !oldest) {
      break
    }
    history = await callStructuredAgentSession<AgentSessionHistoryResult>(
      target,
      'agentSession.history',
      { sessionId, direction: 'before', cursor: oldest, limit: AGENT_SESSION_HISTORY_MAX_LIMIT }
    )
  }
  const items = pages.toReversed().flat()
  return wholeMessages(target, sessionId, items)
}

/** A page carries long messages cut to fit; the export reads those few whole. */
async function wholeMessages(
  target: RuntimeClientTarget,
  sessionId: string,
  items: AgentJournalRenderItem[]
): Promise<AgentJournalRenderItem[]> {
  const cut = items.filter((item) => item.shortened && item.body.kind === 'message')
  if (cut.length === 0 || !(await supportsStructuredAgentSessionItemDetail(target))) {
    return items
  }
  const whole = new Map<string, AgentJournalRenderItem>()
  for (const item of cut) {
    const full = await readStructuredAgentSessionItem(target, sessionId, item.itemId).catch(
      () => null
    )
    if (full) {
      whole.set(item.itemId, full)
    }
  }
  return items.map((item) => whole.get(item.itemId) ?? item)
}
