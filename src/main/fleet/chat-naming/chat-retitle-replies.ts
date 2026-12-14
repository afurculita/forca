// Forca fork: the agent's own replies, read in full for Re-title with AI. The conversation outline
// cuts each reply to 200 characters for the side rail, which is too little to say what a chat is about.
import type { AgentJournalRenderItem } from '../../../shared/agent-session/journal/agent-session-journal-types'
import { nativeChatProseToMarkdown } from '../../../shared/native-chat/transcript/row-content/native-chat-prose'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'

/** How many of the newest turns a re-title reads. */
const RETITLE_TURNS = 3

/** The chat agent's replies as plain prose, oldest first: no subagents, no code blocks. */
export function agentReplyTexts(items: readonly AgentJournalRenderItem[]): string[] {
  return items.flatMap((item) => {
    const { body } = item
    if (body.kind !== 'message' || body.role !== 'assistant' || item.agentId !== undefined) {
      return []
    }
    const text = nativeChatProseToMarkdown(body.blocks)
      .replace(/```[\s\S]*?(?:```|$)/g, ' ')
      .replace(/\*\*|`/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    return text ? [text] : []
  })
}

/** The agent's replies in the newest turns, without tool output; null when no host is running. */
export async function readLatestAgentReplies(sessionId: string): Promise<string[] | null> {
  const host = getStructuredAgentSessionHost()
  if (!host) {
    return null
  }
  const reads = await host.journalReads(sessionId)
  const { snapshot } = await reads.operationWindow({
    latestTurns: RETITLE_TURNS,
    withoutToolOutput: true
  })
  return agentReplyTexts(snapshot.items)
}
