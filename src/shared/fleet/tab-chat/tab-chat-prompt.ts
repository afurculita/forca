// Forca fork: the quick-answer prompt behind the floating tab chat (fleet/plans/tab-chat.md).
// The server bundle must stay ASCII: non-ASCII characters are written as escapes.

export const TAB_CHAT_KINDS = ['page', 'terminal', 'file', 'diff'] as const
export type TabChatKind = (typeof TAB_CHAT_KINDS)[number]

export const TAB_CHAT_BODY_CHARS = 30_000
export const TAB_CHAT_SELECTION_CHARS = 8_000
export const TAB_CHAT_QUESTION_CHARS = 4_000
export const TAB_CHAT_TURN_CHARS = 4_000
export const TAB_CHAT_HISTORY_TURNS = 6
export const TAB_CHAT_LABEL_CHARS = 500
const ELLIPSIS = '…'

/** What the chat sees of one tab. */
export type TabChatContext = {
  kind: TabChatKind
  /** The tab's name, as on its tab. */
  title: string
  /** URL for a page, folder for a terminal, path for a file or diff. */
  location: string
  /** A capped slice of the tab's content. Empty when it could not be read. */
  body: string
  /** The selected text, when there is one. */
  selection?: string
  /** Short facts: language, shell, last exit code. */
  facts?: Record<string, string>
}

export type TabChatTurn = { role: 'user' | 'assistant'; text: string }

export const TAB_CHAT_MODELS = ['haiku', 'sonnet', 'opus'] as const
export type TabChatModel = (typeof TAB_CHAT_MODELS)[number]

export type TabChatAskRequest = {
  /** The tab's id: one model call at a time per tab. */
  tabId: string
  question: string
  history: TabChatTurn[]
  /** Absent when the person took the tab's context off. */
  context?: TabChatContext
  /** The agent that answers (any agent text generation runs); Claude when absent. */
  agent?: string
  /** That agent's model; Haiku (or the agent's default) when absent. */
  model?: string
  /** The effort, as the model's thinking level; the model's own when absent. */
  effort?: string
}

export type TabChatAnswer = { text: string }

/** Keeps the start: the top of a page or a file says what it is. */
export function capHead(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}${ELLIPSIS}`
}

/** Keeps the end: a terminal's newest lines say the most. */
export function capTail(text: string, max: number): string {
  return text.length <= max ? text : `${ELLIPSIS}${text.slice(text.length - max + 1)}`
}

const KIND_WORDS: Record<TabChatKind, { what: string; where: string }> = {
  page: { what: 'a web page', where: 'Address' },
  terminal: { what: 'a terminal', where: 'Folder' },
  file: { what: 'a file open in the editor', where: 'Path' },
  diff: { what: 'code changes (a diff)', where: 'Path' }
}

const KIND_HINTS: Record<TabChatKind, string> = {
  page: 'Answer from the page text. Say so when the page does not hold the answer.',
  terminal:
    'When a shell command helps, put it alone in a ```sh block. Do not claim you ran anything.',
  file: 'Name lines by number when it helps. Show code changes as short snippets.',
  diff: 'Lines starting with + were added and - were removed. Point out real bugs first.'
}

// Forca fork (fleet/plans/wikipedia.md, step 4): a reading view marks its headings [§n]; the chat
// turns the marks in an answer into links that scroll the view to that section.
const SECTION_HINT =
  "Headings in the content end with marks like [§3]. After a sentence that uses a section, add that section's mark, like [§3]. Use only marks that are in the content."

function contextLines(context: TabChatContext): string[] {
  const words = KIND_WORDS[context.kind]
  const facts = Object.entries(context.facts ?? {}).map(([key, value]) => `${key}: ${value}`)
  return [
    `The person is looking at ${words.what}.`,
    `Title: ${capHead(context.title, TAB_CHAT_LABEL_CHARS)}`,
    `${words.where}: ${capHead(context.location, TAB_CHAT_LABEL_CHARS)}`,
    ...facts,
    ...(context.selection
      ? [
          '',
          'They selected this part:',
          '<<<',
          capHead(context.selection, TAB_CHAT_SELECTION_CHARS),
          '>>>'
        ]
      : []),
    '',
    'Content:',
    '<<<',
    context.body ? capHead(context.body, TAB_CHAT_BODY_CHARS) : '(could not be read)',
    '>>>'
  ]
}

export function buildTabChatPrompt(request: TabChatAskRequest): string {
  const history = request.history.slice(-TAB_CHAT_HISTORY_TURNS)
  return [
    'You answer questions inside a developer app, in a small chat window that floats over a tab.',
    'Be short and direct: a few sentences or a short list. Simple everyday English. Markdown is fine.',
    'You cannot click, type, edit files or run commands. If the person asks you to act, say what to do instead.',
    ...(request.context
      ? [
          KIND_HINTS[request.context.kind],
          ...(request.context.body.includes('[§') ? [SECTION_HINT] : []),
          '',
          ...contextLines(request.context)
        ]
      : []),
    ...(history.length > 0
      ? [
          '',
          'Earlier in this chat:',
          ...history.map(
            (turn) =>
              `${turn.role === 'user' ? 'Person' : 'You'}: ${capHead(turn.text, TAB_CHAT_TURN_CHARS)}`
          )
        ]
      : []),
    '',
    `Question: ${capHead(request.question, TAB_CHAT_QUESTION_CHARS)}`
  ].join('\n')
}

/** The model's reply, or null when it gave nothing usable. */
export function parseTabChatReply(raw: string): TabChatAnswer | null {
  const text = raw.trim()
  return text ? { text } : null
}
