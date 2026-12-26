// The note a chat shows when it changed the shared memory: what changed, with Undo.
import { parseBotMemoryFacts } from '../../shared/bot-memory-lines'
import type { AgentMemoryHistoryRow } from '../../shared/agent-memory/agent-memory-history-rows'
import { botMemoryUpdatedNoteBody } from '../../shared/bots/soul-memory/bot-memory-updated-note'
import { writeStructuredAgentSessionOrcaNote } from '../native-chat/agent-session-wire/structured-agent-session-orca-note'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'

const factText = ({ line }: { line: string }): string =>
  parseBotMemoryFacts(line)[0]?.text ?? line.trim()

/** Writes (or, after an Undo, revises) the note in the chat that made row `row`. */
export async function noteAgentMemoryChange(
  row: Pick<AgentMemoryHistoryRow, 'id' | 'sessionId' | 'change'>,
  scopeLabel: string,
  undone = false
): Promise<void> {
  const host = getStructuredAgentSessionHost()
  if (!host || !row.sessionId) {
    return
  }
  const body = botMemoryUpdatedNoteBody({
    botId: '',
    added: row.change.added.map(factText),
    removed: row.change.removed.map(factText),
    topics: [],
    otherChanges: 0,
    shared: { historyId: row.id, scope: scopeLabel, undone }
  })
  try {
    await writeStructuredAgentSessionOrcaNote(host, row.sessionId, `agent-memory:${row.id}`, body)
  } catch (error) {
    // The chat may be gone; the change itself stands and History still shows it.
    console.warn('[agent-memory] Could not note a memory change in its chat:', error)
  }
}
