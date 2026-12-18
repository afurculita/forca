// Forca fork (fleet/plans/command-box.md, step 2): what the command box list shows for a query.
// Pure: it names the rows the box makes itself (run, sum, web search, ask an agent) and which
// result sources to search, in order. The Start box list fills the sources with real results.
import { evaluateSum, formatSum } from './command-box-calc'
import { convertUnits } from './command-box-units'
import type { CommandBoxQuery } from './command-box-query'
import { webShortcutUrl, type WebShortcut } from './web-shortcuts'

/** Things the box can search. The list owns how each one is searched and drawn. */
export type CommandBoxSource =
  | 'rooms'
  | 'pages'
  | 'files'
  | 'terminals'
  | 'commands'
  | 'agent-commands'
  | 'skills'
  | 'tasks'

/** Where a message goes. */
export type CommandBoxSendTarget = 'new-room' | 'this-room'

/** A row the box makes itself, rather than one found in a source. */
export type CommandBoxOwnRow =
  /** Search a site; with no words it opens the site itself. */
  | { kind: 'web'; shortcut: WebShortcut; query: string; url: string }
  /** Run a shell command in a new terminal under the room. */
  | { kind: 'run'; command: string }
  /** The answer to a sum; `value` is null while the sum is not whole yet. */
  | { kind: 'calc'; expression: string; value: string | null }
  /** Send the text to an agent. */
  | { kind: 'send'; target: CommandBoxSendTarget; text: string }
  /** Start an agent on the first task found (`#` mode). */
  | { kind: 'start-task' }
  /** Nothing to do yet; the list shows a hint, like "Type a shell command". */
  | { kind: 'hint'; hint: 'run-empty' | 'calc-empty' }

export type CommandBoxPlan = {
  /** Rows above the source results; the first one is selected when there is one. */
  lead: CommandBoxOwnRow[]
  /** Sources to search with `sourceQuery`, in the order their sections show. */
  sources: CommandBoxSource[]
  sourceQuery: string
  /** Rows below the source results. */
  tail: CommandBoxOwnRow[]
  /** The empty box shows the sidebar tree, not a list. */
  showTree: boolean
}

export type CommandBoxPlanContext = {
  /** True when the box's target view is in a room that has a chat to send to. */
  roomHasChat: boolean
}

/** Search results sit first in the sidebar: where you go most is rooms, then pages, then files. */
const JUMP_SOURCES: readonly CommandBoxSource[] = [
  'rooms',
  'pages',
  'files',
  'terminals',
  'commands',
  'tasks'
]

const MENTION_SOURCES: readonly CommandBoxSource[] = [
  'files',
  'pages',
  'terminals',
  'rooms',
  'tasks'
]

const COMMAND_SOURCES: readonly CommandBoxSource[] = ['commands', 'agent-commands', 'skills']

const plan = (part: Partial<CommandBoxPlan>): CommandBoxPlan => ({
  lead: [],
  sources: [],
  sourceQuery: '',
  tail: [],
  showTree: false,
  ...part
})

/** A keyword with no words opens the site's own front page. */
export function webShortcutHome(shortcut: Pick<WebShortcut, 'url'>): string {
  try {
    return new URL(shortcut.url.replace('%s', '')).origin
  } catch {
    return shortcut.url
  }
}

function sendRows(text: string, context: CommandBoxPlanContext): CommandBoxOwnRow[] {
  const rows: CommandBoxOwnRow[] = [{ kind: 'send', target: 'new-room', text }]
  if (context.roomHasChat) {
    rows.push({ kind: 'send', target: 'this-room', text })
  }
  return rows
}

export function commandBoxPlan(
  query: CommandBoxQuery,
  context: CommandBoxPlanContext
): CommandBoxPlan {
  switch (query.mode) {
    case 'empty':
      return plan({ showTree: true })
    case 'command':
      return plan({ sources: [...COMMAND_SOURCES], sourceQuery: query.query })
    case 'mention':
      return plan({ sources: [...MENTION_SOURCES], sourceQuery: query.query })
    case 'task':
      return plan({
        sources: ['tasks'],
        sourceQuery: query.query,
        tail: query.query ? [{ kind: 'start-task' }] : []
      })
    case 'run':
      return plan({
        lead: [
          query.command
            ? { kind: 'run', command: query.command }
            : { kind: 'hint', hint: 'run-empty' }
        ],
        sources: ['terminals'],
        sourceQuery: query.command
      })
    case 'calc': {
      if (!query.expression) {
        return plan({ lead: [{ kind: 'hint', hint: 'calc-empty' }] })
      }
      const value = evaluateSum(query.expression)
      return plan({
        lead: [
          {
            kind: 'calc',
            expression: query.expression,
            // A plain sum, else a unit conversion like `3 km in mi`.
            value: value === null ? convertUnits(query.expression) : formatSum(value)
          }
        ]
      })
    }
    case 'web':
      return plan({
        lead: [
          {
            kind: 'web',
            shortcut: query.shortcut,
            query: query.query,
            url: query.query
              ? webShortcutUrl(query.shortcut, query.query)
              : webShortcutHome(query.shortcut)
          }
        ]
      })
    case 'message':
      return plan({ lead: sendRows(query.text, context) })
    case 'jump':
      return plan({
        sources: [...JUMP_SOURCES],
        sourceQuery: query.query,
        tail: [{ kind: 'send', target: 'new-room', text: query.query }]
      })
  }
}
