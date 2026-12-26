// Forca fork: when you come back to a chat, or ask for a recap, it is written into the chat as a
// row, so it stays in the chat's history. A row is written only when there is a recap to read:
// like Claude Code's own recap, a return with nothing written (summaries off, or a Claude chat
// whose cache went cold) shows nothing. A recap you asked for says why instead; a failure is
// reported to the recap bar.
import { writeInChat } from '../../bots/chats/bot-chat-status-line'
import {
  SESSION_RECAP_CHAT_ID_PREFIX,
  SESSION_RECAP_CHAT_PRESENTATION,
  sessionRecapChatText
} from '../../../shared/fleet/session-recap/session-recap-chat-row'
import type {
  SessionRecapCatchUp,
  SessionRecapCatchUpInput
} from '../../../shared/fleet/session-recap/session-recap-types'
import { readSessionRecapConfig } from './session-recap-store'

const SUMMARIES_OFF = 'Recap summaries are off. Pick a model next to "Summary by" to turn them on.'
const NOTHING_WRITTEN =
  "Claude's cache for this chat has gone cold, or Claude is not running. A recap now would read the whole chat again at full price; try again after the next turn."

export type SessionRecapChatWriter = (sessionId: string, text: string) => void

const writeRecapRow: SessionRecapChatWriter = (sessionId, text) =>
  writeInChat(
    sessionId,
    { kind: 'status', text, presentation: SESSION_RECAP_CHAT_PRESENTATION },
    `${SESSION_RECAP_CHAT_ID_PREFIX}:${sessionId}`
  )

export async function catchUpIntoChat(
  input: SessionRecapCatchUpInput,
  /** Null: no recap was written (a Claude chat's cache went cold). */
  catchUp: () => Promise<SessionRecapCatchUp | null>,
  write: SessionRecapChatWriter = writeRecapRow
): Promise<SessionRecapCatchUp | null> {
  const { model } = await readSessionRecapConfig()
  const answer = model === 'off' ? null : await catchUp()
  if (!answer) {
    if (input.asked) {
      throw new Error(model === 'off' ? SUMMARIES_OFF : NOTHING_WRITTEN)
    }
    return null
  }
  write(
    input.sessionId,
    sessionRecapChatText({
      headline: answer.headline,
      goal: answer.goal,
      done: answer.done,
      problems: answer.problems,
      files: input.facts.files.length,
      added: input.facts.added,
      removed: input.facts.removed,
      agents: input.facts.agents.length,
      prompts: input.prompts ?? 0,
      since: input.since ?? input.facts.at,
      ...(input.asked ? { asked: true as const } : {})
    })
  )
  return answer
}
