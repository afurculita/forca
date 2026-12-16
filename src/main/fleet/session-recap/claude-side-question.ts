// Forca fork: a side question asked inside a running Claude chat, the way Claude Code writes its
// own recap: the chat's model, its whole conversation and its warm prompt cache, no tools, and
// nothing added to the chat. The SDK sends it as a `side_question` control request.
import type { ClaudeSession } from '../../claude/structured/claude-structured-session-state'
import type { ClaudeControlQuery } from '../../claude/sdk-transport/claude-agent-sdk-control-requests'

/** Room for the chat's own model to read a long conversation and answer. */
export const CLAUDE_SIDE_QUESTION_TIMEOUT_MS = 120_000

/** Null: the chat has no running Claude to ask. */
export type ForcaSideQuestion = (
  sessionId: string,
  question: string,
  signal?: AbortSignal
) => Promise<string> | null

export type ForcaClaudeSideQuestion = (question: string, signal?: AbortSignal) => Promise<string>

type SideAnswer = { response: string; synthetic: boolean } | null
type SideQuestioner = (question: string, options: { signal?: AbortSignal }) => Promise<SideAnswer>

// askSideQuestion exists at runtime but is absent from Query's declaration.
function sideQuestioner(query: ClaudeControlQuery): SideQuestioner | null {
  const ask = 'askSideQuestion' in query ? query.askSideQuestion : null
  return typeof ask === 'function'
    ? (question, options) => Promise.resolve(ask.call(query, question, options) as SideAnswer)
    : null
}

type RunControl = <T>(
  subtype: string,
  invoke: (query: ClaudeControlQuery) => Promise<T>,
  timeoutMs?: number | null
) => Promise<T>

/** The control surface's member; `missing` rejects for an SDK or relay without the request. */
export function forcaClaudeSideQuestion(
  run: RunControl,
  missing: (subtype: string) => Promise<never>
): ForcaClaudeSideQuestion {
  return (question, signal) =>
    run(
      'side_question',
      async (query) => {
        const ask = sideQuestioner(query)
        if (!ask) {
          return missing('side_question')
        }
        const answer = await ask(question, signal ? { signal } : {})
        // A synthetic answer is the CLI's placeholder, not the model's.
        if (!answer || answer.synthetic || !answer.response.trim()) {
          throw new Error('Claude gave no answer to the recap question.')
        }
        return answer.response
      },
      CLAUDE_SIDE_QUESTION_TIMEOUT_MS
    )
}

/** The Claude adapter's member: asks the chat's live connection, or null when none runs. */
export function claudeSessionSideQuestion(
  sessions: ReadonlyMap<string, ClaudeSession>
): ForcaSideQuestion {
  return (sessionId, question, signal) => {
    const connection = sessions.get(sessionId)?.connection
    if (!connection || connection.closed || !connection.askSideQuestion) {
      return null
    }
    return connection.askSideQuestion(question, signal)
  }
}

/** The adapter router's member: the question goes to whichever adapter owns the live chat. */
export function routedSideQuestion(
  live: (sessionId: string) => { askSideQuestion?: ForcaSideQuestion } | null | undefined
): ForcaSideQuestion {
  return (sessionId, question, signal) =>
    live(sessionId)?.askSideQuestion?.(sessionId, question, signal) ?? null
}
