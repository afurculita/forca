// Forca fork: the Haiku prompt that turns the next steps or options at the end of an agent's reply
// into a few buttons the person can click to answer. A button's text is what it sends, word for word.

export const NEXT_STEPS_REPLY_CHARS = 4000
export const NEXT_STEPS_ASK_CHARS = 600
export const NEXT_STEPS_MAX = 3
// A numbered list of options at the end of a reply may give one more button than the model does.
const LISTED_MAX = 4
const TEXT_CHARS = 80
// Only the reply's last lines are checked for an offer: next steps sit at the end.
const CUE_CHARS = 400
// The server bundle must stay ASCII: non-ASCII characters are written as escapes.
const ELLIPSIS = '\u2026'

export type NextStepsRequest = {
  /** The chat's conversation id: one model call at a time per chat. */
  sessionId: string
  /** The agent's last reply. */
  reply: string
  /** What the person last asked, for context. */
  ask?: string
}

/** One button. Its text is shown on it and sent as the message, word for word. */
export type NextStepAction = { text: string }

export type NextStepsResult = { actions: NextStepAction[] }

// Phrases a reply uses when it ends on something for the person to pick or start. Bare words like
// "next" or "commit" are left out: most replies that only report use them too.
const CUES =
  /\b(next up|next steps?:|would you like|do you want|if you want|want me to|should i|shall i|i can also|i could|let me know|tell me if|which (one|do you|option)|ready to|not (yet )?committed|isn['\u2019]?t committed|uncommitted|left to do|still to do|remaining (work|steps?)|follow[- ]?up)\b/i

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

const LIST_ITEM = /^\s*(?:(\d+)|([a-dA-D]))[.)]\s+(\S.*)$/
// The line that brings in the list must offer a choice, so a closing summary list is not taken.
const LIST_LEAD = /\b(options?|choose|pick|which|next|want|would|could|can|prefer|either|ways?)\b/i

function listMarker(match: RegExpExecArray): string {
  return match[1] ?? (match[2] ?? '').toUpperCase()
}

function isSequence(markers: readonly string[]): boolean {
  const first = markers[0] === '1' ? 1 : markers[0] === 'A' ? 'A'.charCodeAt(0) : null
  if (first === null) {
    return false
  }
  return markers.every((marker, index) =>
    first === 1 ? marker === String(index + 1) : marker === String.fromCharCode(first + index)
  )
}

/**
 * Buttons read straight from a numbered list of options that ends a reply, with no model call.
 * Null when the reply does not end that way. Each item is one line; a question may follow the list.
 */
export function listedNextSteps(reply: string): NextStepAction[] | null {
  const lines = reply
    .trim()
    .split('\n')
    .filter((line) => line.trim() !== '')
  let end = lines.length
  const last = lines[end - 1]
  const trailingQuestion = last && !LIST_ITEM.test(last) && last.trim().endsWith('?') ? last : null
  if (trailingQuestion) {
    end -= 1
  }
  const items: RegExpExecArray[] = []
  let index = end - 1
  for (; index >= 0; index--) {
    const match = LIST_ITEM.exec(lines[index] ?? '')
    if (!match) {
      break
    }
    items.unshift(match)
  }
  const lead = trailingQuestion ?? lines[index] ?? ''
  const leadOffers = /[:?]\s*$/.test(lead) && LIST_LEAD.test(lead)
  const markers = items.map(listMarker)
  if (items.length < 2 || items.length > LISTED_MAX || !leadOffers || !isSequence(markers)) {
    return null
  }
  return items.map((match, position) => ({
    text: clean(`Option ${markers[position]}: ${match[3] ?? ''}`, TEXT_CHARS)
  }))
}

/** The one message several picked buttons send together. */
export function combinedNextSteps(texts: readonly string[]): string {
  if (texts.length === 1) {
    return texts[0] ?? ''
  }
  return ['Do these, in order:', ...texts.map((text, index) => `${index + 1}. ${text}`)].join('\n')
}

export function buildNextStepsPrompt(request: NextStepsRequest): string {
  return [
    'A coding agent just finished a reply to a developer. Some replies end with next steps, options,',
    'remaining work or a question for the developer. Turn those into buttons the developer can click.',
    '',
    'Rules:',
    `- Give at most ${NEXT_STEPS_MAX} buttons, the most useful first. Only things the reply itself offers or names as next or remaining.`,
    '- If the reply does not end with next steps, options or a question, give an empty list.',
    '- Each button is one instruction to the agent, written as the developer. It is shown on the button and sent word for word, so it must make sense on its own next to the reply.',
    `- 2 to 10 plain words, at most ${TEXT_CHARS} characters, starting with a verb. Examples: "Do step 5: split the right side", "Fix the stacked hover cards", "Rebuild the app".`,
    '- For a yes/no question, give the yes answer as a button.',
    '- If the reply says changes are not committed yet and nothing it mentions blocks a commit, add the button "Commit the changes". Skip it if the reply says the commit failed or is blocked.',
    '- Simple everyday English. No markdown.',
    '',
    'Reply with JSON only, no other text: ["...", "..."]',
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

function itemText(item: unknown): unknown {
  if (typeof item === 'string') {
    return item
  }
  if (!item || typeof item !== 'object') {
    return undefined
  }
  if ('text' in item) {
    return item.text
  }
  // Older hosts answer {label, message}; the label is the short text the button showed.
  return 'label' in item ? item.label : undefined
}

/** Buttons from a list of strings or button objects, cleaned. Bad items are dropped. */
export function readNextStepActions(value: unknown, max = NEXT_STEPS_MAX): NextStepAction[] {
  if (!Array.isArray(value)) {
    return []
  }
  const actions: NextStepAction[] = []
  const seen = new Set<string>()
  for (const item of value) {
    const text = clean(itemText(item), TEXT_CHARS)
    const key = text.toLowerCase()
    if (!text || seen.has(key)) {
      continue
    }
    seen.add(key)
    actions.push({ text })
    if (actions.length === max) {
      break
    }
  }
  return actions
}

/** The model's buttons, cleaned. Anything it got wrong becomes no buttons. */
export function parseNextStepsReply(raw: string): NextStepsResult {
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end <= start) {
    return { actions: [] }
  }
  try {
    return { actions: readNextStepActions(JSON.parse(raw.slice(start, end + 1))) }
  } catch {
    return { actions: [] }
  }
}
