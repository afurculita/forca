// Forca fork: the part of a chat that one recap row covers: its messages, their facts, and how
// many prompts you sent in it. "Since you left" and "Recap now" both build theirs here.
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { buildSessionRecapFacts } from '../../../../shared/fleet/session-recap/session-recap-facts'
import { buildSessionRecapEvents } from '../../../../shared/fleet/session-recap/session-recap-events'
import { SESSION_RECAP_CHAT_PRESENTATION } from '../../../../shared/fleet/session-recap/session-recap-chat-row'
import { nativeChatSubagentEntries } from '@/components/native-chat/subagents/native-chat-subagent-scope'

const NO_ROWS = new Map()

export type SessionRecapPart = {
  rows: readonly NativeChatMessage[]
  facts: ReturnType<typeof buildSessionRecapFacts>
  prompts: number
}

export function sessionRecapPart(rows: readonly NativeChatMessage[]): SessionRecapPart {
  return {
    rows,
    facts: buildSessionRecapFacts({
      messages: rows,
      subagents: nativeChatSubagentEntries(rows, NO_ROWS).values(),
      now: null,
      working: false,
      partial: false,
      at: 0
    }),
    prompts: rows.filter((row) => row.role === 'user' && !row.agentId).length
  }
}

/** What the part's summary is written from; empty when nothing happened in it. */
export function sessionRecapPartEvents(part: SessionRecapPart): string {
  return buildSessionRecapEvents(part.rows).text
}

export function isSessionRecapRow(message: NativeChatMessage): boolean {
  return message.blocks.some(
    (block) => block.type === 'text' && block.presentation === SESSION_RECAP_CHAT_PRESENTATION
  )
}

/** The messages after the newest recap row in the chat; the whole chat when it has none. */
export function messagesSinceLastRecap(
  messages: readonly NativeChatMessage[]
): readonly NativeChatMessage[] {
  const last = messages.findLastIndex(isSessionRecapRow)
  return messages.slice(last + 1).filter((row) => !isSessionRecapRow(row))
}
