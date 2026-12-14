// Forca fork: the Haiku prompt behind each subagent card's one-line summary.

export const SUBAGENT_SUMMARY_TITLE_CHARS = 300
export const SUBAGENT_SUMMARY_MESSAGE_CHARS = 6000
export const SUBAGENT_SUMMARY_TOOL_CHARS = 300
const REPLY_CHARS = 280
// The server bundle must stay ASCII: non-ASCII characters are written as escapes.
const ELLIPSIS = '\u2026'

export type SubagentSummaryRequest = {
  /** The subagent's id: one model call at a time per subagent. */
  agentId: string
  title: string
  /** 'working' while it runs; otherwise how it ended. */
  state: string
  /** The tool it runs now, as "Bash: pnpm test". */
  tool?: string
  /** The newest thing it said; once it ends, its result. */
  message: string
}

export type SubagentSummary = { text: string }

/** Keeps the end of a long message: the newest words say the most. */
export function subagentSummaryMessageTail(message: string): string {
  const trimmed = message.trim()
  return trimmed.length <= SUBAGENT_SUMMARY_MESSAGE_CHARS
    ? trimmed
    : `${ELLIPSIS}${trimmed.slice(trimmed.length - SUBAGENT_SUMMARY_MESSAGE_CHARS + 1)}`
}

export function buildSubagentSummaryPrompt(request: SubagentSummaryRequest): string {
  const running = request.state === 'working'
  return [
    'A coding agent handed a task to a helper agent. Tell the busy developer what they need to know about the helper.',
    running
      ? 'The helper is still working. Say what it is doing now and what it found so far.'
      : `The helper has ended (${request.state}). Say what it found or changed, and anything the developer must do.`,
    'Write one or two short plain sentences, at most 35 words. Simple everyday English.',
    'No preamble, no quotes, no markdown, no lists. Do not repeat the task title.',
    '',
    `Task title: ${request.title}`,
    ...(request.tool ? [`Tool it runs now: ${request.tool}`] : []),
    '',
    "The helper's newest message:",
    '<<<',
    subagentSummaryMessageTail(request.message),
    '>>>'
  ].join('\n')
}

/** The model's reply as one clean line, or null when it gave nothing usable. */
export function parseSubagentSummaryReply(raw: string): SubagentSummary | null {
  const text = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'\u201c]+|["'\u201d]+$/g, '')
    .trim()
  if (!text) {
    return null
  }
  return {
    text:
      text.length > REPLY_CHARS ? `${text.slice(0, REPLY_CHARS - 1).trimEnd()}${ELLIPSIS}` : text
  }
}
