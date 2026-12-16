// Forca fork: the prompt that turns plain English typed at a shell prompt into one command, or
// says the request needs several steps (fleet/plans/tab-chat.md, step 4).
// The server bundle must stay ASCII: non-ASCII characters are written as escapes.
import { capHead, capTail } from './tab-chat-prompt'

export const ENGLISH_LINE_REQUEST_CHARS = 2_000
export const ENGLISH_LINE_RECENT_CHARS = 6_000
export const ENGLISH_LINE_LABEL_CHARS = 500
const COMMAND_CHARS = 2_000
const NOTE_CHARS = 300

export type EnglishLineRequest = {
  /** The terminal pane's key: one model call at a time per pane. */
  laneId: string
  request: string
  cwd: string
  platform: string
  /** The newest terminal lines, for context. */
  recent: string
  /** "Just give me a command": never answer with a task. */
  commandOnly?: boolean
}

export type EnglishLineAnswer =
  | { kind: 'command'; command: string; explain: string }
  | { kind: 'task'; summary: string }

export function buildEnglishLinePrompt(request: EnglishLineRequest): string {
  return [
    "You turn a plain English request, typed at a shell prompt, into a shell command for the person's terminal.",
    `Platform: ${capHead(request.platform, ENGLISH_LINE_LABEL_CHARS)}. Folder: ${capHead(request.cwd, ENGLISH_LINE_LABEL_CHARS)}.`,
    'Reply with JSON only, no other text, in one of these two shapes:',
    '{"kind":"command","command":"<one line>","explain":"<one short plain sentence: what it does>"}',
    '{"kind":"task","summary":"<one short plain sentence: the steps it needs>"}',
    request.commandOnly
      ? 'Always use kind "command": the best single command line for the request.'
      : 'Use "command" when one command line does it (pipes and && are fine). Use "task" when it needs several separate steps, file edits, or decisions.',
    'Never invent file names or flags. Prefer read-only commands when the request allows. No sudo unless asked.',
    '',
    'Recent terminal output:',
    '<<<',
    capTail(request.recent.trim(), ENGLISH_LINE_RECENT_CHARS) || '(empty)',
    '>>>',
    '',
    `Request: ${capHead(request.request.trim(), ENGLISH_LINE_REQUEST_CHARS)}`
  ].join('\n')
}

function oneLine(text: string, max: number): string {
  return capHead(text.replace(/\s*\n\s*/g, ' ').trim(), max)
}

/** The model's JSON, checked. Null when it gave nothing usable. */
export function parseEnglishLineReply(raw: string): EnglishLineAnswer | null {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start === -1 || end <= start) {
    return null
  }
  let value: unknown
  try {
    value = JSON.parse(raw.slice(start, end + 1))
  } catch {
    return null
  }
  if (!value || typeof value !== 'object') {
    return null
  }
  const reply = value as Record<string, unknown>
  if (reply.kind === 'command' && typeof reply.command === 'string' && reply.command.trim()) {
    return {
      kind: 'command',
      command: oneLine(reply.command, COMMAND_CHARS),
      explain: typeof reply.explain === 'string' ? oneLine(reply.explain, NOTE_CHARS) : ''
    }
  }
  if (reply.kind === 'task' && typeof reply.summary === 'string' && reply.summary.trim()) {
    return { kind: 'task', summary: oneLine(reply.summary, NOTE_CHARS) }
  }
  return null
}
