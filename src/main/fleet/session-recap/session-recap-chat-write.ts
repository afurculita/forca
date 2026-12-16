// Forca fork: when you come back to a chat, its "since you left" recap is written into the chat as
// a row, so it stays in the chat's history. Summaries off: the row carries the facts only. A failed
// summary still writes the facts, then reports the error to the recap bar.
import { writeInChat } from '../../bots/bot-chat-status-line'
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

export type SessionRecapChatWriter = (sessionId: string, text: string) => void

const writeRecapRow: SessionRecapChatWriter = (sessionId, text) =>
  writeInChat(
    sessionId,
    { kind: 'status', text, presentation: SESSION_RECAP_CHAT_PRESENTATION },
    `${SESSION_RECAP_CHAT_ID_PREFIX}:${sessionId}`
  )

export async function catchUpIntoChat(
  input: SessionRecapCatchUpInput,
  /** Null: no recap was written (a Claude chat's cache went cold); the row keeps the facts. */
  catchUp: () => Promise<SessionRecapCatchUp | null>,
  write: SessionRecapChatWriter = writeRecapRow
): Promise<SessionRecapCatchUp | null> {
  const { model } = await readSessionRecapConfig()
  let answer: SessionRecapCatchUp | null = null
  let failure: unknown = null
  if (model !== 'off') {
    try {
      answer = await catchUp()
    } catch (error) {
      failure = error
    }
  }
  write(
    input.sessionId,
    sessionRecapChatText({
      headline: answer?.headline ?? null,
      goal: answer?.goal ?? null,
      done: answer?.done ?? [],
      problems: answer?.problems ?? [],
      files: input.facts.files.length,
      added: input.facts.added,
      removed: input.facts.removed,
      agents: input.facts.agents.length,
      prompts: input.prompts ?? 0,
      since: input.since ?? input.facts.at,
      ...(input.asked ? { asked: true as const } : {})
    })
  )
  if (failure !== null) {
    throw failure
  }
  return answer
}
