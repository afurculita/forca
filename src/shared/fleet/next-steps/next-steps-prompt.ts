// Forca fork: the Haiku prompt that turns the next steps or options at the end of an agent's reply
// into a few buttons the person can click to answer.

export const NEXT_STEPS_REPLY_CHARS = 4000
export const NEXT_STEPS_ASK_CHARS = 600
export const NEXT_STEPS_MAX = 3
const LABEL_CHARS = 48
const MESSAGE_CHARS = 400
// Only the reply's last lines are checked for an offer: next steps sit at the end.
const CUE_CHARS = 900
// The server bundle must stay ASCII: non-ASCII characters are written as escapes.
const ELLIPSIS = '…'

export type NextStepsRequest = {
  /** The chat's conversation id: one model call at a time per chat. */
  sessionId: string
  /** The agent's last reply. */
  reply: string
  /** What the person last asked, for context. */
  ask?: string
}

/** One button: its short label, and the message it sends. */
export type NextStepAction = { label: string; message: string }

export type NextStepsResult = { actions: NextStepAction[] }

// Words a reply uses when it ends on something for the person to pick or start.
const CUES =
  /\b(next|options?|would you like|do you want|want me to|should i|shall i|i can|i could|could also|remaining|left to do|still to do|to do|todo|follow[- ]?up|steps?\s+\d|either|choose|pick|ready to|let me know|which one|not committed|uncommitted|commit|or\b[^.]*\?)/i

function tail(text: string, chars: number): string {
  const trimmed = text.trim()
  return trimmed.length <= chars
    ? trimmed
    : `${ELLIPSIS}${trimmed.slice(trimmed.length - chars + 1)}`
}

export function nextStepsReplyTail(reply: string): string {
  return tail(reply, NEXT_STEPS_REPLY_CHARS)
}

export function nextStepsAskTail(ask: string): string {
  return tail(ask, NEXT_STEPS_ASK_CHARS)
}

/** Whether the end of a reply looks like it offers next steps or options. Saves model calls. */
export function replyMayOfferNextSteps(reply: string): boolean {
  const end = tail(reply, CUE_CHARS)
  return end.trimEnd().endsWith('?') || CUES.test(end)
}

export function buildNextStepsPrompt(request: NextStepsRequest): string {
  return [
    'A coding agent just finished a reply to a developer. Some replies end with next steps, options,',
    'remaining work or a question for the developer. Turn those into buttons the developer can click.',
    '',
    'Rules:',
    `- Give at most ${NEXT_STEPS_MAX} buttons, the most useful first. Only things the reply itself offers or names as next or remaining.`,
    '- If the reply does not end with next steps, options or a question, give an empty list.',
    '- label: what the button does, 2 to 6 plain words, starting with a verb. Example: "Do step 5", "Rebuild the app".',
    '- message: what clicking sends to the agent, written as the developer, short and clear. Example: "Go ahead with step 5: split the right side of a room."',
    '- For a yes/no question, give the yes answer as a button.',
    '- If the reply says changes are not committed yet and nothing it mentions blocks a commit, add a button to commit them. Example: label "Commit the changes", message "Commit these changes." Skip it if the reply says the commit failed or is blocked.',
    '- Simple everyday English. No markdown.',
    '',
    'Reply with JSON only, no other text: [{"label": "...", "message": "..."}]',
    '',
    ...(request.ask
      ? ['What the developer asked:', '<<<', nextStepsAskTail(request.ask), '>>>', '']
      : []),
    "The agent's reply:",
    '<<<',
    nextStepsReplyTail(request.reply),
    '>>>'
  ].join('\n')
}

function clean(value: unknown, chars: number): string {
  if (typeof value !== 'string') {
    return ''
  }
  const text = value
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > chars ? `${text.slice(0, chars - 1).trimEnd()}${ELLIPSIS}` : text
}

/** The model's buttons, cleaned. Anything it got wrong becomes no buttons. */
export function parseNextStepsReply(raw: string): NextStepsResult {
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end <= start) {
    return { actions: [] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw.slice(start, end + 1))
  } catch {
    return { actions: [] }
  }
  if (!Array.isArray(parsed)) {
    return { actions: [] }
  }
  const actions: NextStepAction[] = []
  const seen = new Set<string>()
  for (const item of parsed) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const record = item as Record<string, unknown>
    const label = clean(record.label, LABEL_CHARS)
    const message = clean(record.message, MESSAGE_CHARS)
    const key = label.toLowerCase()
    if (!label || !message || seen.has(key)) {
      continue
    }
    seen.add(key)
    actions.push({ label, message })
    if (actions.length === NEXT_STEPS_MAX) {
      break
    }
  }
  return { actions }
}
