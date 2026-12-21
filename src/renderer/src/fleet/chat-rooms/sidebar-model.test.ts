import { describe, expect, it } from 'vitest'
import { chatPaneKey } from '../../../../shared/agent-session/view/chat-pane-address'
import type { OutsideSplit, SplitPart } from './outside-split-model'
import {
  chatTabForPane,
  roomTabOrder,
  sidebarModel,
  sidebarTabOrder,
  splitRowName,
  splitSeparator,
  tabPartName,
  type SidebarModel,
  type SidebarModelInput,
  type SidebarTab
} from './sidebar-model'
import type { TabOwnerLink } from './tab-owner-model'

// A workspace: a terminal chat (cli), a native chat (native), pages, a plain terminal and a file.
const tab = (id: string, contentType: SidebarTab['contentType'], entityId = id): SidebarTab => ({
  id,
  entityId,
  contentType,
  lastFocusedAt: 1
})
const TABS: SidebarTab[] = [
  tab('cli', 'terminal', 'pty-cli'),
  tab('native', 'agent-session', 'sess1'),
  tab('page', 'browser'),
  tab('shell', 'terminal', 'pty-shell'),
  tab('file', 'editor'),
  tab('docs', 'browser'),
  tab('tests', 'terminal', 'pty-tests')
]
const CLI = 'tab:cli' as const
const own = (chat: TabOwnerLink['chat'], at: number, by: TabOwnerLink['by'] = 'user') => ({
  chat,
  by,
  at
})

function input(over: Partial<SidebarModelInput> = {}): SidebarModelInput {
  return {
    tabs: TABS,
    panes: [
      { id: 'left', tabOrder: ['cli', 'native'] },
      { id: 'right', tabOrder: ['page', 'shell', 'file', 'docs', 'tests'] }
    ],
    roomPanes: ['right'],
    owners: { links: {}, shared: {} },
    rooms: {},
    chats: [
      { paneKey: 'cli:leaf', tabId: 'cli', listed: true },
      { paneKey: chatPaneKey('sess1'), tabId: 'native', listed: true }
    ],
    sharedFolded: false,
    loose: {},
    tidy: { sort: 'opened', group: 'none' },
    sortData: (id) => ({ title: id, url: null, kind: 'page', openedAt: 0, lastSeen: 0 }),
    splits: [],
    splitOnScreen: null,
    onScreen: new Set(),
    ...over
  }
}

const tabsIds = (model: SidebarModel): string[] =>
  model.tabs.flatMap((group) => group.rows.map((row) => row.tabId))
const chatOf = (model: SidebarModel, chatTabId: string) =>
  model.chats.find((chat) => chat.chatTabId === chatTabId)
const partIds = (model: SidebarModel, chatTabId: string): string[][] =>
  chatOf(model, chatTabId)?.parts.map((part) => part.map((row) => row.tabId)) ?? []

type Case = {
  name: string
  over: Partial<SidebarModelInput>
  tabs?: string[]
  parts?: Record<string, string[][]>
  order?: string[]
  room?: [string, string[]]
}

const ROOM_ON = { on: true, treeOpen: true }

const CASES: Case[] = [
  {
    name: 'Tabs lists pages, plain terminals and files; chats are their own rows',
    over: {},
    tabs: ['page', 'shell', 'file', 'docs', 'tests'],
    order: ['page', 'shell', 'file', 'docs', 'tests', 'cli', 'native']
  },
  {
    name: "an open chat's tabs sit under its row, flat, in its tab row's order",
    over: { owners: { links: { file: own(CLI, 1), page: own(CLI, 2) }, shared: {} } },
    tabs: ['shell', 'docs', 'tests'],
    parts: { cli: [['page', 'file']] },
    order: ['shell', 'docs', 'tests', 'cli', 'page', 'file', 'native']
  },
  {
    name: 'a tab whose chat is closed stays in Tabs',
    over: { owners: { links: { page: own('session:gone', 1) }, shared: {} } },
    tabs: ['page', 'shell', 'file', 'docs', 'tests']
  },
  {
    name: 'one list per part: the room panes in order, then other panes, then tabs in no pane',
    over: {
      panes: [
        { id: 'left', tabOrder: ['cli', 'native', 'docs'] },
        { id: 'right', tabOrder: ['page', 'shell'] },
        { id: 'below', tabOrder: ['tests', 'file'] }
      ],
      roomPanes: ['below', 'right'],
      tabs: [...TABS, tab('lost', 'browser')],
      owners: {
        links: Object.fromEntries(
          ['lost', 'docs', 'shell', 'file', 'tests', 'page'].map((id, at) => [id, own(CLI, at)])
        ),
        shared: {}
      }
    },
    parts: { cli: [['tests', 'file'], ['page', 'shell'], ['docs'], ['lost']] }
  },
  {
    name: 'shared tabs leave Tabs while a room is open, and head each room, not a plain chat',
    over: {
      rooms: { [CLI]: ROOM_ON },
      owners: { links: { file: own(CLI, 1) }, shared: { docs: { at: 1 } } }
    },
    tabs: ['page', 'shell', 'tests'],
    order: ['page', 'shell', 'tests', 'cli', 'docs', 'file', 'native'],
    room: ['cli', ['docs', 'file']]
  },
  {
    name: 'a page room: its parent row is on top, above the chat, and not one of its parts',
    over: {
      rooms: { [CLI]: { ...ROOM_ON, rootTabId: 'page' } },
      owners: { links: { page: own(CLI, 1), file: own(CLI, 2) }, shared: {} }
    },
    parts: { cli: [['file']] },
    order: ['shell', 'docs', 'tests', 'page', 'cli', 'file', 'native'],
    room: ['cli', ['page', 'file']]
  },
  {
    name: 'a folded room draws only its parent and chat rows; its keys still step through all',
    over: {
      rooms: { [CLI]: { on: true, treeOpen: false, rootTabId: 'page' } },
      owners: { links: { page: own(CLI, 1), file: own(CLI, 2) }, shared: {} }
    },
    order: ['shell', 'docs', 'tests', 'page', 'cli', 'native'],
    room: ['cli', ['page', 'file']]
  },
  {
    name: 'a folded Shared group draws no rows, but a room still steps through it',
    over: {
      rooms: { [CLI]: ROOM_ON },
      sharedFolded: true,
      owners: { links: {}, shared: { docs: { at: 1 } } }
    },
    order: ['page', 'shell', 'file', 'tests', 'cli', 'native'],
    room: ['cli', ['docs']]
  },
  {
    name: 'a view opened from another sits one level under its top view, oldest first',
    over: {
      loose: {
        docs: { from: 'page', at: 3 },
        tests: { from: 'docs', at: 2 },
        file: { from: 'cli', at: 1 }
      }
    },
    tabs: ['page', 'shell', 'file'],
    order: ['page', 'tests', 'docs', 'shell', 'file', 'cli', 'native']
  },
  {
    name: 'Tabs sorts and groups as tidied',
    over: {
      tidy: { sort: 'title', group: 'kind' },
      sortData: (id) => ({
        title: id,
        url: null,
        kind: id === 'page' || id === 'docs' ? 'page' : 'terminal',
        openedAt: 0,
        lastSeen: 0
      })
    },
    tabs: ['docs', 'page', 'file', 'shell', 'tests']
  },
  {
    name: 'a chat the list leaves out draws no rows; a room with no chat row still has its tabs',
    over: {
      chats: [{ paneKey: chatPaneKey('sess1'), tabId: 'native', listed: false }],
      rooms: { [CLI]: ROOM_ON },
      owners: { links: { file: own(CLI, 1) }, shared: {} }
    },
    order: ['page', 'shell', 'docs', 'tests'],
    room: ['cli', ['file']]
  }
]

describe('sidebarModel', () => {
  it.each(CASES)('$name', ({ over, tabs, parts, order, room }) => {
    const model = sidebarModel(input(over))
    if (tabs) {
      expect(tabsIds(model)).toEqual(tabs)
    }
    for (const [chatTabId, lists] of Object.entries(parts ?? {})) {
      expect(partIds(model, chatTabId)).toEqual(lists)
    }
    if (order) {
      expect(sidebarTabOrder(model)).toEqual(order)
    }
    if (room) {
      const chat = chatOf(model, room[0])
      expect(chat ? roomTabOrder(chat) : null).toEqual(room[1])
    }
  })

  it('marks what is on screen and what an agent opened unseen', () => {
    const model = sidebarModel(
      input({
        tabs: TABS.map((entry) =>
          entry.id === 'file' ? { ...entry, lastFocusedAt: undefined } : entry
        ),
        owners: { links: { file: own(CLI, 1, 'agent'), page: own(CLI, 2, 'agent') }, shared: {} },
        onScreen: new Set(['cli', 'page', 'shell'])
      })
    )
    expect(chatOf(model, 'cli')?.on).toBe(true)
    expect(chatOf(model, 'native')?.on).toBe(false)
    expect(chatOf(model, 'cli')?.parts[0]).toEqual([
      { tabId: 'page', on: true, isNew: false },
      { tabId: 'file', on: false, isNew: true }
    ])
    expect(model.tabs[0]?.rows[0]).toEqual({ tabId: 'shell', on: true, isNew: false, children: [] })
  })

  it('lists the outside splits on the shelf, the one on screen lit', () => {
    const split: OutsideSplit = {
      id: 's1',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'page' },
        { kind: 'tab', tabId: 'shell' }
      ]
    }
    expect(sidebarModel(input({ splits: [split], splitOnScreen: 's1' })).shelf).toEqual([
      { split, on: true }
    ])
  })
})

describe('chatTabForPane', () => {
  it('finds a terminal chat by its terminal and a native chat by its session', () => {
    expect(chatTabForPane(TABS, 'pty-cli:leaf-1')?.id).toBe('cli')
    expect(chatTabForPane(TABS, chatPaneKey('sess1'))?.id).toBe('native')
    expect(chatTabForPane(TABS, chatPaneKey('gone'))).toBeNull()
  })
})

const names: Record<string, string> = {
  google: 'google.com',
  term: 'Terminal 1',
  db: 'db shell',
  'session:fix': 'Fix the checkout bug'
}
const nameOf = (part: SplitPart): string =>
  names[part.kind === 'tab' ? part.tabId : part.chat] ?? ''

describe('splitRowName', () => {
  it('joins parts side by side with |', () => {
    const split: OutsideSplit = {
      id: 's1',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'google' },
        { kind: 'room', chat: 'session:fix' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('google.com | Fix the checkout bug')
  })

  it('joins parts one above the other with /', () => {
    const split: OutsideSplit = {
      id: 's2',
      direction: 'column',
      parts: [
        { kind: 'tab', tabId: 'term' },
        { kind: 'tab', tabId: 'db' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('Terminal 1 / db shell')
  })

  it('names every part, in order, up to four', () => {
    const split: OutsideSplit = {
      id: 's3',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'db' },
        { kind: 'tab', tabId: 'google' },
        { kind: 'room', chat: 'session:fix' },
        { kind: 'tab', tabId: 'term' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe(
      'db shell | google.com | Fix the checkout bug | Terminal 1'
    )
  })

  it('leaves out a part with no name and trims the rest', () => {
    const split: OutsideSplit = {
      id: 's4',
      direction: 'row',
      parts: [
        { kind: 'tab', tabId: 'gone' },
        { kind: 'tab', tabId: 'term' }
      ]
    }
    expect(splitRowName(split, nameOf)).toBe('Terminal 1')
    expect(splitRowName(split, () => '  x  ')).toBe('x | x')
  })
})

describe('splitSeparator', () => {
  it('is | for a row and / for a column', () => {
    expect(splitSeparator('row')).toBe('|')
    expect(splitSeparator('column')).toBe('/')
  })
})

describe('tabPartName', () => {
  const labels = new Map([
    ['a', 'Staging site'],
    ['b', 'zsh']
  ])

  it('uses the AI name the Tabs row shows, else the label', () => {
    expect(tabPartName('b', { b: 'Unit tests' }, labels)).toBe('Unit tests')
    expect(tabPartName('a', { b: 'Unit tests' }, labels)).toBe('Staging site')
  })

  it('is empty for a tab not in the list', () => {
    expect(tabPartName('c', {}, labels)).toBe('')
  })
})
