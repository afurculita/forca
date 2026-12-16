// Forca fork: turns what we read from a tab into the context the floating tab chat sends
// (fleet/plans/tab-chat.md, step 1). Pure: the live readers live in tab-context-read.ts.
import {
  TAB_CHAT_BODY_CHARS,
  TAB_CHAT_LABEL_CHARS,
  TAB_CHAT_SELECTION_CHARS,
  capHead,
  capTail,
  type TabChatContext
} from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { videoChipLabel } from '../video/video-ask-context'

/** The newest terminal lines we send; older ones rarely help. */
export const TERMINAL_CONTEXT_LINES = 200

function clean(text: string | null | undefined): string {
  return (text ?? '').replace(/\r\n?/g, '\n')
}

function cleanSelection(text: string | null | undefined): string | undefined {
  const value = clean(text).trim()
  return value ? capHead(value, TAB_CHAT_SELECTION_CHARS) : undefined
}

function label(text: string): string {
  return capHead(text.trim(), TAB_CHAT_LABEL_CHARS)
}

export function pageContext(input: {
  title: string
  url: string
  text: string
  selection?: string | null
}): TabChatContext {
  const body = clean(input.text)
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, index, lines) => line !== '' || (index > 0 && lines[index - 1] !== ''))
    .join('\n')
    .trim()
  const selection = cleanSelection(input.selection)
  return {
    kind: 'page',
    title: label(input.title || input.url),
    location: label(input.url),
    body: capHead(body, TAB_CHAT_BODY_CHARS),
    ...(selection ? { selection } : {})
  }
}

export function terminalContext(input: {
  title: string
  cwd: string
  text: string
  selection?: string | null
}): TabChatContext {
  const lines = clean(input.text).split('\n')
  while (lines.length > 0 && lines.at(-1)?.trim() === '') {
    lines.pop()
  }
  const body = lines.slice(-TERMINAL_CONTEXT_LINES).join('\n')
  const selection = cleanSelection(input.selection)
  return {
    kind: 'terminal',
    title: label(input.title),
    location: label(input.cwd),
    body: capTail(body, TAB_CHAT_BODY_CHARS),
    ...(selection ? { selection } : {})
  }
}

export type LineRange = { startLine: number; endLine: number }

/** Numbers each line ("12| text") so answers can point at lines the person sees. */
export function numberLines(text: string, firstLine = 1): string {
  const lines = clean(text).split('\n')
  const width = String(firstLine + lines.length - 1).length
  return lines
    .map((line, index) => `${String(firstLine + index).padStart(width)}| ${line}`)
    .join('\n')
}

export function fileContext(input: {
  title: string
  path: string
  language: string
  text: string
  selection?: (LineRange & { text: string }) | null
}): TabChatContext {
  const selection = input.selection ? cleanSelection(input.selection.text) : undefined
  const facts: Record<string, string> = {}
  if (input.language) {
    facts.Language = input.language
  }
  if (selection && input.selection) {
    facts['Selected lines'] = `${input.selection.startLine}-${input.selection.endLine}`
  }
  return {
    kind: 'file',
    title: label(input.title),
    location: label(input.path),
    body: capHead(numberLines(input.text), TAB_CHAT_BODY_CHARS),
    ...(selection ? { selection } : {}),
    ...(Object.keys(facts).length > 0 ? { facts } : {})
  }
}

export function diffContext(input: {
  title: string
  path: string
  diff: string
  selection?: string | null
}): TabChatContext {
  const selection = cleanSelection(input.selection)
  return {
    kind: 'diff',
    title: label(input.title),
    location: label(input.path),
    body: capHead(clean(input.diff).trim(), TAB_CHAT_BODY_CHARS),
    ...(selection ? { selection } : {})
  }
}

/** Monaco's ILineChange: an end line of 0 means that side has no lines (pure add or delete). */
export type LineChange = {
  originalStartLineNumber: number
  originalEndLineNumber: number
  modifiedStartLineNumber: number
  modifiedEndLineNumber: number
}

/** A unified diff (without file headers) from a diff editor's two texts and its line changes. */
export function unifiedDiffFromLineChanges(
  original: string,
  modified: string,
  changes: readonly LineChange[],
  contextLines = 2
): string {
  const before = clean(original).split('\n')
  const after = clean(modified).split('\n')
  const hunks: string[] = []
  for (const change of changes) {
    const removed =
      change.originalEndLineNumber === 0
        ? []
        : before.slice(change.originalStartLineNumber - 1, change.originalEndLineNumber)
    const added =
      change.modifiedEndLineNumber === 0
        ? []
        : after.slice(change.modifiedStartLineNumber - 1, change.modifiedEndLineNumber)
    // For a pure insert, Monaco's original start is the line the new lines follow.
    const lastBefore =
      change.originalEndLineNumber === 0
        ? change.originalStartLineNumber
        : change.originalStartLineNumber - 1
    const leadStart = Math.max(0, lastBefore - contextLines)
    const lead = before.slice(leadStart, lastBefore)
    const afterIndex =
      change.originalEndLineNumber === 0
        ? change.originalStartLineNumber
        : change.originalEndLineNumber
    const trail = before.slice(afterIndex, afterIndex + contextLines)
    const oldStart = leadStart + 1
    const newStart =
      (change.modifiedEndLineNumber === 0
        ? change.modifiedStartLineNumber + 1
        : change.modifiedStartLineNumber) - lead.length
    hunks.push(
      [
        `@@ -${oldStart},${lead.length + removed.length + trail.length} +${newStart},${lead.length + added.length + trail.length} @@`,
        ...lead.map((line) => ` ${line}`),
        ...removed.map((line) => `-${line}`),
        ...added.map((line) => `+${line}`),
        ...trail.map((line) => ` ${line}`)
      ].join('\n')
    )
  }
  return hunks.join('\n')
}

/** The short words on the context chip: what the chat sees. */
export function contextChipLabel(context: TabChatContext): string {
  if (context.kind === 'page') {
    // A video says what is sent: "▶︎ Channel · transcript · at 3:34" (fleet/plans/youtube.md).
    const video = videoChipLabel(context)
    if (video) {
      return video
    }
    return context.location.replace(/^https?:\/\//, '').replace(/\/$/, '') || context.title
  }
  if (context.kind === 'terminal') {
    return context.location ? `${context.title} · ${shortPath(context.location)}` : context.title
  }
  return context.location || context.title
}

/** "~/app" for a folder in the home folder; the last two parts for a long path. */
export function shortPath(path: string, home?: string): string {
  const withHome = home && path.startsWith(home) ? `~${path.slice(home.length)}` : path
  const parts = withHome.split('/').filter(Boolean)
  if (parts.length <= 3) {
    return withHome
  }
  return `…/${parts.slice(-2).join('/')}`
}

/** How many lines the selection spans, for the selection chip. */
export function selectionLineCount(selection: string): number {
  return selection.split('\n').length
}
