import { describe, expect, it } from 'vitest'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TabCreateMenuOption } from '@/components/tab-bar/create-menu/tab-create-menu-options'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { matchCommandBoxTasks, taskPrompt, withCommandBoxRows } from './command-box-entry'
import { parseCommandBoxQuery } from './command-box-query'
import { DEFAULT_WEB_SHORTCUTS } from './web-shortcuts'

const task = (
  id: string,
  key: string,
  title: string,
  category: 'todo' | 'doing' | 'done'
): FleetTaskSummary =>
  ({
    ref: { adapter: 'local', sourceId: 'forca', id },
    key,
    title,
    status: { id: category, label: category, category }
  }) as FleetTaskSummary

const TASKS = [
  task('1', 'FOR-317', 'Normal workspaces lose the tab strip', 'done'),
  task('2', 'FOR-1317', 'Another task', 'todo'),
  task('3', 'FOR-412', 'Sigils in the Start box list', 'doing')
]

const MENU: TabCreateMenuOption[] = [
  { id: 'terminal', kind: 'new-terminal', keywords: ['shell'], label: 'Terminal' },
  { id: 'browser', kind: 'new-browser', keywords: ['web', 'page'], label: 'Browser' }
]

const ENTRY_ROWS: ActiveOption[] = [{ kind: 'menu', option: MENU[0] }]

const rowsFor = (text: string): ActiveOption[] =>
  withCommandBoxRows(ENTRY_ROWS, {
    query: parseCommandBoxQuery({ text, shortcuts: DEFAULT_WEB_SHORTCUTS }),
    tasks: TASKS,
    menuOptions: MENU,
    agentPickerEntries: undefined,
    terminalPending: false
  })

const forcaKinds = (rows: ActiveOption[]): string[] =>
  rows.map((row) => (row.kind === 'forca' ? row.option.row.kind : row.kind))

describe('withCommandBoxRows', () => {
  it('keeps the entry’s own rows for an empty box, a word, a sentence and a mention', () => {
    for (const text of ['', 'palette', 'why does it fail?', 'fix @sta']) {
      expect(rowsFor(text)).toBe(ENTRY_ROWS)
    }
  })

  it('shows only the web row for a keyword and a space', () => {
    const rows = rowsFor('gh react')
    expect(forcaKinds(rows)).toEqual(['web'])
    expect(rows[0].kind === 'forca' && rows[0].option.id).toBe('forca-box:web:github:react')
  })

  it('shows a run row, or a hint while the command is empty', () => {
    expect(forcaKinds(rowsFor('!pnpm test'))).toEqual(['run'])
    expect(forcaKinds(rowsFor('!'))).toEqual(['hint'])
  })

  it('shows the sum', () => {
    const [row] = rowsFor('=6*7')
    expect(row.kind === 'forca' && row.option.row).toEqual({
      kind: 'calc',
      expression: '6*7',
      value: '42'
    })
  })

  it('lists matching tasks for #, open ones first', () => {
    const rows = rowsFor('#for')
    expect(
      rows.map(
        (row) => row.kind === 'forca' && row.option.row.kind === 'task' && row.option.row.task.key
      )
    ).toEqual(['FOR-1317', 'FOR-412', 'FOR-317'])
  })

  it('lists the create commands for /, filtered by the word after it', () => {
    expect(rowsFor('/').map((row) => row.kind === 'menu' && row.option.id)).toEqual([
      'terminal',
      'browser'
    ])
    expect(rowsFor('/brow').map((row) => row.kind === 'menu' && row.option.id)).toEqual(['browser'])
  })
})

describe('matchCommandBoxTasks', () => {
  it('matches a number against the end of the key only', () => {
    expect(matchCommandBoxTasks(TASKS, '317').map((item) => item.key)).toEqual(['FOR-317'])
  })
  it('matches words in the key or title', () => {
    expect(matchCommandBoxTasks(TASKS, 'sigils').map((item) => item.key)).toEqual(['FOR-412'])
  })
  it('lists every task, open first, for an empty search', () => {
    expect(matchCommandBoxTasks(TASKS, '', 2).map((item) => item.key)).toEqual([
      'FOR-1317',
      'FOR-412'
    ])
  })
})

describe('taskPrompt', () => {
  it('names the key and title', () => {
    expect(taskPrompt(TASKS[2])).toBe('Work on FOR-412: Sigils in the Start box list')
  })
})

describe('withCommandBoxRows: a message from the chat input (step 4)', () => {
  const ask = {
    kind: 'agent',
    option: { id: 'forca-ask:claude', agent: 'claude', label: 'Claude' }
  } as ActiveOption
  const kinds = (rows: ActiveOption[]): string[] =>
    rows.map((row) =>
      row.kind === 'forca' ? `forca:${row.option.row.kind}` : `${row.kind}:${row.option.id}`
    )
  const message = (input: Partial<Parameters<typeof withCommandBoxRows>[1]>) =>
    withCommandBoxRows([...ENTRY_ROWS, ask], {
      query: { mode: 'message', text: 'why does it fail?' },
      tasks: [],
      menuOptions: MENU,
      agentPickerEntries: undefined,
      terminalPending: undefined,
      composer: true,
      ...input
    })

  it('asks first, then sends to a mentioned chat, then asks in this room, then the rest', () => {
    // Enter never puts a message into a chat that exists: "Ask" (a new chat) leads.
    expect(
      kinds(
        message({
          sendChats: [{ chat: 'session:a', tabId: 't-a', name: 'Fix login' }],
          room: { kind: 'view', tabId: 'r', name: 'Terminal 1' }
        })
      )
    ).toEqual(['forca:ask', 'forca:send-chat', 'forca:ask-room', 'menu:terminal'])
  })

  it('has no "Ask in this room" when the view on screen is a chat', () => {
    // That chat may be busy; a message must never land in it unasked.
    expect(
      kinds(message({ room: { kind: 'chat', chat: 'tab:r', tabId: 'r', name: 'Docs' } }))
    ).toEqual(['forca:ask', 'menu:terminal'])
  })

  it('keeps the "Ask" rows when the entry dropped them, so Enter starts a new chat', () => {
    // Text that names an agent makes the entry list that agent instead of "Ask" rows.
    const claude = {
      agent: 'claude',
      label: 'Claude',
      rows: [{ kind: 'chat', agent: 'claude' }],
      surfaces: ['chat'],
      defaultSurface: 'chat',
      terminal: { options: {} },
      structured: { options: {} },
      catalog: { origin: 'unknown' }
    } as NonNullable<Parameters<typeof withCommandBoxRows>[1]['agentPickerEntries']>[number]
    const rows = withCommandBoxRows([...ENTRY_ROWS], {
      query: { mode: 'message', text: 'ask claude about the plan' },
      tasks: [],
      menuOptions: MENU,
      agentPickerEntries: [claude],
      terminalPending: undefined,
      composer: true,
      room: { kind: 'chat', chat: 'tab:r', tabId: 'r', name: 'Docs' }
    })
    expect(kinds(rows)).toEqual(['forca:ask', 'menu:terminal'])
  })

  it('puts "Solved before" after the room row, before the rest', () => {
    expect(
      kinds(
        message({
          room: { kind: 'view', tabId: 'r', name: 'Terminal 1' },
          solved: [{ text: 'Lesson: use a worktree', source: 'project' }]
        })
      )
    ).toEqual(['forca:ask', 'forca:ask-room', 'forca:solved', 'menu:terminal'])
  })

  it('has no "Send to" without a mention, and no room row without a view', () => {
    expect(kinds(message({ sendChats: [], room: null }))).toEqual(['forca:ask', 'menu:terminal'])
  })

  it('keeps the entry rows as they are without the chat input', () => {
    expect(kinds(message({ composer: false }))).toEqual(['menu:terminal', 'agent:forca-ask:claude'])
  })
})
