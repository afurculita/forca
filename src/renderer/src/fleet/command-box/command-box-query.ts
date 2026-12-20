// Forca fork (fleet/plans/command-box.md, step 1): what the text in the command box means.
// One character at the start picks a job (/ # ! =), @ anywhere starts a mention, a web keyword and
// a space search a site, a sentence is a message to an agent, and anything else jumps to things.
import { normalizeKeyword, type WebShortcut } from './web-shortcuts'

/** A chip in the box: something mentioned or attached, as in the chat input. */
export type CommandBoxPillKind =
  | 'file'
  | 'page'
  | 'terminal'
  | 'chat'
  | 'task'
  | 'image'
  | 'skill'
  | 'command'

export type CommandBoxQuery =
  | { mode: 'empty' }
  /** `/…` alone: Forca commands, the agent's commands, skills. */
  | { mode: 'command'; query: string }
  /** `@…` just before the caret: pick something to mention. `start` is where the `@` is. */
  | { mode: 'mention'; query: string; start: number }
  /** `#…`: tasks. */
  | { mode: 'task'; query: string }
  /** `!…`: a shell command for a new terminal. */
  | { mode: 'run'; command: string }
  /** `=…`: a sum. */
  | { mode: 'calc'; expression: string }
  /** A web keyword and a space: search that site. */
  | { mode: 'web'; shortcut: WebShortcut; query: string }
  /** A sentence, a second line, or pills: a message to an agent. */
  | { mode: 'message'; text: string }
  /** A short word or two: rooms, pages, files, terminals, commands, tasks. */
  | { mode: 'jump'; query: string }

export type CommandBoxQueryInput = {
  text: string
  /** Where the caret is; mentions only count when the `@` word ends here. Defaults to the end. */
  caret?: number
  pillCount?: number
  /** The web shortcuts for the current space (`shortcutsForSpace`). */
  shortcuts: readonly WebShortcut[]
}

/** First words that make a short text a request to an agent rather than a search. */
const MESSAGE_STARTS = new Set([
  'why',
  'how',
  'what',
  'where',
  'when',
  'who',
  'which',
  'can',
  'could',
  'should',
  'would',
  'does',
  'do',
  'did',
  'is',
  'are',
  'will',
  'explain',
  'fix',
  'add',
  'make',
  'write',
  'review',
  'create',
  'update',
  'remove',
  'delete',
  'refactor',
  'rename',
  'move',
  'test',
  'debug',
  'implement',
  'show',
  'tell',
  'help',
  'summarize',
  'compare',
  'please'
])

/** Four or more words read as a sentence, whatever the first word is. */
const SENTENCE_WORDS = 4

/** The `@word` that ends at the caret, if any. An `@` inside an address (a@b) does not count. */
function mentionAt(text: string, caret: number): { query: string; start: number } | null {
  const before = text.slice(0, caret)
  const match = /(^|\s)@([^\s@]*)$/.exec(before)
  if (!match) {
    return null
  }
  return { query: match[2], start: before.length - match[2].length - 1 }
}

/** True when the text reads as something to send to an agent. */
export function looksLikeMessage(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed) {
    return false
  }
  if (trimmed.includes('\n') || trimmed.endsWith('?')) {
    return true
  }
  const words = trimmed.split(/\s+/)
  if (words.length >= SENTENCE_WORDS) {
    return true
  }
  // Why: one word like "test" or "review" is far more often a search for a file or a room than
  // a request, so a verb only counts once something follows it.
  return words.length >= 2 && MESSAGE_STARTS.has(words[0].toLowerCase())
}

export function parseCommandBoxQuery(input: CommandBoxQueryInput): CommandBoxQuery {
  const { text, shortcuts } = input
  const caret = Math.min(input.caret ?? text.length, text.length)
  const pillCount = input.pillCount ?? 0
  const trimmed = text.trim()

  // Why first: a mention can sit inside a message ("fix @start…"), and while it is being typed
  // the list must offer things to mention, whatever the rest of the text is.
  const mention = mentionAt(text, caret)
  if (mention) {
    return { mode: 'mention', ...mention }
  }
  if (!trimmed) {
    return pillCount > 0 ? { mode: 'message', text: '' } : { mode: 'empty' }
  }

  const lead = trimmed[0]
  const rest = trimmed.slice(1)
  // Why: "/review the diff" is the agent's command with words after it, so it is sent as a
  // message; only a lone "/word" lists commands. "/model fable" is the box's own (FOR-468).
  if (lead === '/' && (!/\s/.test(rest) || /^model\s/i.test(rest))) {
    return { mode: 'command', query: rest }
  }
  if (lead === '#') {
    return { mode: 'task', query: rest.trim() }
  }
  if (lead === '!') {
    return { mode: 'run', command: rest.trim() }
  }
  if (lead === '=') {
    return { mode: 'calc', expression: rest.trim() }
  }

  const space = text.trimStart().search(/\s/)
  if (space > 0 && pillCount === 0) {
    const keyword = normalizeKeyword(text.trimStart().slice(0, space))
    const shortcut = shortcuts.find((entry) => normalizeKeyword(entry.keyword) === keyword)
    if (shortcut) {
      return { mode: 'web', shortcut, query: text.trimStart().slice(space).trim() }
    }
  }

  if (pillCount > 0 || looksLikeMessage(text)) {
    return { mode: 'message', text: trimmed }
  }
  return { mode: 'jump', query: trimmed }
}
