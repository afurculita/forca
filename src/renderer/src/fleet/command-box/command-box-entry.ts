// Forca fork (fleet/plans/command-box.md, step 2): the command box inside the Start box's list.
// The pane's tab bar entry still owns the list; this swaps its rows for a sigil's rows (/ # ! =
// and web keywords) and leaves a short word or a sentence to the entry's own results.
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import { findMatchingTabCreateMenuOptions } from '@/components/tab-bar/create-menu/tab-create-menu-options'
import type { TabCreateMenuOption } from '@/components/tab-bar/create-menu/tab-create-menu-options'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import type { TabAgentLaunchOption } from '@/components/tab-bar/create-entry/tab-agent-launch-options'
import { isAskAgentOption, withAskAgentRows } from '../new-tab/ask-agent-rows'
import type { CommandBoxModelPick } from './command-box-model-pick'
import {
  commandBoxModelRows,
  modelCommandQuery,
  type CommandBoxModelRow
} from './command-box-model-command'
import type { CommandBoxQuery } from './command-box-query'
import { commandBoxPlan, type CommandBoxOwnRow } from './command-box-rows'
import type { CommandBoxChat, CommandBoxRoomTarget } from './command-box-target-model'
import type { CommandBoxSolved } from './command-box-solved'

/** A row the command box adds to the entry's list (`ActiveOption` kind `forca`). */
export type CommandBoxEntryOption = {
  id: string
  row:
    | CommandBoxOwnRow
    | { kind: 'task'; task: FleetTaskSummary }
    // An "Ask <agent>" row that sends the chat input's message (step 3), not the search text.
    | { kind: 'ask'; option: TabAgentLaunchOption }
    // Step 4: the message into a chat `@`-mentioned in it, or into the room on screen.
    | { kind: 'send-chat'; chat: CommandBoxChat }
    | { kind: 'ask-room'; target: CommandBoxRoomTarget }
    // Step 6: a memory line that answers the question, last of the message rows.
    | { kind: 'solved'; solved: CommandBoxSolved }
    // FOR-427: a forca:// address typed in the box; `valid` is false when it names no place.
    | { kind: 'go'; url: string; valid: boolean }
    // FOR-468: `/model` lists the agent's models; a pick is for the next send.
    | { kind: 'model'; model: CommandBoxModelRow }
    // `#`: "Start ‹agent› on KEY" opens a chat linked to the task (fleet/plans/tasks-redesign.md).
    | { kind: 'task-chat'; option: TabAgentLaunchOption; task: FleetTaskSummary }
}

const MAX_TASKS = 6

const rowId = (row: CommandBoxOwnRow): string => {
  switch (row.kind) {
    case 'web':
      return `forca-box:web:${row.shortcut.id}:${row.query}`
    case 'run':
      return `forca-box:run:${row.command}`
    case 'calc':
      return `forca-box:calc:${row.expression}`
    case 'send':
      return `forca-box:send:${row.target}`
    case 'start-task':
      return 'forca-box:start-task'
    case 'hint':
      return `forca-box:hint:${row.hint}`
  }
}

const own = (row: CommandBoxOwnRow): ActiveOption => ({
  kind: 'forca',
  option: { id: rowId(row), row }
})

/**
 * Tasks for a `#` search, open ones first. A number matches the end of the key, so `#317` finds
 * FOR-317; words match the key or the title.
 */
export function matchCommandBoxTasks(
  tasks: readonly FleetTaskSummary[],
  query: string,
  limit = MAX_TASKS
): FleetTaskSummary[] {
  const text = query.trim().toLowerCase()
  const matches = (task: FleetTaskSummary): boolean => {
    if (!text) {
      return true
    }
    const key = (task.key ?? '').toLowerCase()
    if (/^\d+$/.test(text)) {
      return key.endsWith(`-${text}`) || key === text
    }
    return key.includes(text) || task.title.toLowerCase().includes(text)
  }
  const open = (task: FleetTaskSummary): number => (task.status?.category === 'done' ? 1 : 0)
  return tasks
    .filter(matches)
    .sort((left, right) => open(left) - open(right))
    .slice(0, limit)
}

/** The first line of a task for an agent: its key and title. */
export function taskPrompt(task: FleetTaskSummary): string {
  return `Work on ${task.key ? `${task.key}: ` : ''}${task.title}`
}

export type CommandBoxEntryInput = {
  query: CommandBoxQuery
  tasks: readonly FleetTaskSummary[]
  menuOptions: readonly TabCreateMenuOption[]
  agentPickerEntries: readonly AgentPickerEntry[] | undefined
  terminalPending: boolean | undefined
  /** The model the chip picked for the next send (command-box-model-pick.ts). */
  modelPick?: CommandBoxModelPick | null
  /** The agent the chip shows (Settings' default), whose models `/model` lists. */
  defaultAgent?: string | null
  /** The chat input is the box's text field: its "Ask" rows send what it holds. */
  composer?: boolean
  /** Chats `@`-mentioned in the message: "Send to" each, first. */
  sendChats?: readonly CommandBoxChat[]
  /** The room on screen, for "Ask in this room". */
  room?: CommandBoxRoomTarget | null
  /** "Solved before": memory lines for the question typed. */
  solved?: readonly CommandBoxSolved[]
}

/** The entry's "Ask" rows, made to send the chat input's message with its pills and lines. */
function askFromComposer(rows: ActiveOption[]): ActiveOption[] {
  return rows.map((row) =>
    row.kind === 'agent' && isAskAgentOption(row.option)
      ? {
          kind: 'forca',
          option: {
            id: row.option.id ?? `forca-box:ask:${row.option.agent}`,
            row: { kind: 'ask', option: row.option }
          }
        }
      : row
  )
}

/**
 * A message's rows (fleet/plans/command-box.md, "Plain text"): the "Ask ‹agent›" rows (a new
 * chat) always first, so Enter never puts a message into a chat that already exists. Then "Send to
 * ‹chat›" for each chat @-mentioned, "Ask in this room" for a view with no chat yet, "Solved
 * before", then the rest.
 */
function messageRows(
  rows: ActiveOption[],
  input: CommandBoxEntryInput,
  text: string
): ActiveOption[] {
  const sends: ActiveOption[] = (input.sendChats ?? []).map((chat) => ({
    kind: 'forca',
    option: { id: `forca-box:send-chat:${chat.chat}`, row: { kind: 'send-chat', chat } }
  }))
  const asked = askFromComposer(rows)
  // Only a view with no chat: a chat on screen may be busy, and a message must not land in it.
  const room: ActiveOption[] =
    input.room && input.room.kind !== 'chat'
      ? [
          {
            kind: 'forca',
            option: { id: 'forca-box:ask-room', row: { kind: 'ask-room', target: input.room } }
          }
        ]
      : []
  const solved: ActiveOption[] = (input.solved ?? []).map((line, index) => ({
    kind: 'forca',
    option: { id: `forca-box:solved:${index}:${line.text}`, row: { kind: 'solved', solved: line } }
  }))
  const isAsk = (row: ActiveOption): boolean =>
    row.kind === 'forca' && row.option.row.kind === 'ask'
  const found = asked.filter(isAsk)
  // The entry drops its "Ask" rows when the text names an agent; a message always keeps them.
  const asks =
    found.length > 0
      ? found
      : askFromComposer(
          withAskAgentRows(
            [],
            input.agentPickerEntries,
            text,
            input.terminalPending,
            'search',
            input.modelPick ?? null
          )
        )
  return [...asks, ...sends, ...room, ...solved, ...asked.filter((row) => !isAsk(row))]
}

/**
 * The rows for a sigil or web keyword, or `rows` unchanged for an empty box, a short word, a
 * sentence or a mention (those keep the entry's own results and its "Ask" rows).
 */
export function withCommandBoxRows(
  rows: ActiveOption[],
  input: CommandBoxEntryInput
): ActiveOption[] {
  const { query } = input
  switch (query.mode) {
    case 'web':
    case 'run':
    case 'calc':
      return commandBoxPlan(query, { roomHasChat: false }).lead.map(own)
    case 'task': {
      const found = matchCommandBoxTasks(input.tasks, query.query)
      const taskRows: ActiveOption[] = found.map((task) => ({
        kind: 'forca',
        option: {
          id: `forca-box:task:${task.ref.sourceId}:${task.ref.id}`,
          row: { kind: 'task', task }
        }
      }))
      // "Start Claude on FOR-317": the Ask row for the first task found, once something is typed.
      const first = found[0]
      const start =
        query.query && first
          ? withAskAgentRows(
              [],
              input.agentPickerEntries,
              taskPrompt(first),
              input.terminalPending,
              undefined,
              input.modelPick ?? null
            )
              .slice(0, 1)
              .map((row): ActiveOption =>
                row.kind === 'agent'
                  ? {
                      kind: 'forca',
                      option: {
                        id: `forca-box:task-chat:${first.key}`,
                        row: { kind: 'task-chat', option: row.option, task: first }
                      }
                    }
                  : row
              )
          : []
      return [...taskRows, ...start]
    }
    case 'command': {
      const modelName = modelCommandQuery(query.query)
      if (modelName !== null) {
        const entries = input.agentPickerEntries ?? []
        const entry = entries.find((item) => item.agent === input.defaultAgent) ?? entries[0]
        return commandBoxModelRows(entry, modelName, input.modelPick ?? null).map((model) => ({
          kind: 'forca',
          option: {
            id: `forca-box:model:${model.agent}:${model.model.id}`,
            row: { kind: 'model', model }
          }
        }))
      }
      const menu = query.query
        ? findMatchingTabCreateMenuOptions(query.query, input.menuOptions)
        : [...input.menuOptions]
      return menu.map((option) => ({ kind: 'menu', option }))
    }
    case 'message':
      return input.composer ? messageRows(rows, input, query.text) : rows
    default:
      return input.composer ? askFromComposer(rows) : rows
  }
}
