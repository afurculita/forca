import { describe, expect, it } from 'vitest'
import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  agentTerminalHomes,
  placeNewTab,
  roomLandingPane,
  type PlaceIntent,
  type Placement,
  type PlaceState
} from './room-placement-model'
import { pickRoomEmulatorPane, startBoxPane } from './room-aim-panes'
import type { WorkspaceTabOwners } from './tab-owner-model'

const wt = 'wt'

function tab(id: string, groupId: string, extra: Partial<Tab> = {}): Tab {
  return {
    id,
    groupId,
    worktreeId: wt,
    entityId: id,
    contentType: 'browser',
    label: id,
    customLabel: null,
    color: null,
    sortOrder: 0,
    createdAt: 0,
    ...extra
  } as Tab
}

const group = (id: string): TabGroup =>
  ({ id, worktreeId: wt, activeTabId: null, tabOrder: [] }) as TabGroup

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })

// The person's pane P | room: chat pane L | right side R above Part 2 B.
const layout: TabGroupLayoutNode = {
  type: 'split',
  direction: 'horizontal',
  first: leaf('P'),
  second: {
    type: 'split',
    direction: 'horizontal',
    first: leaf('L'),
    second: { type: 'split', direction: 'vertical', first: leaf('R'), second: leaf('B') }
  }
}

const chatA = tab('chatA', 'L', { contentType: 'agent-session', entityId: 'a' })
const chatB = tab('chatB', 'L', { contentType: 'agent-session', entityId: 'b' })
// Room A's page sits in Part 2; room B's in R. A loose page, a shared page and a plain terminal
// sit in the person's pane P.
const aPage = tab('aPage', 'B')
const bPage = tab('bPage', 'R')
const loose = tab('loose', 'P')
const sharedPage = tab('shared', 'R')
const term = tab('term', 'P', { contentType: 'terminal' })
const emulator = tab('emu', 'B', { contentType: 'simulator' })
const tabs = [chatA, chatB, aPage, bPage, loose, sharedPage, term]

const owners: WorkspaceTabOwners = {
  links: {
    aPage: { chat: 'session:a', by: 'agent', at: 1 },
    bPage: { chat: 'session:b', by: 'user', at: 1 }
  },
  closed: [],
  shared: { shared: { at: 1 } }
}

/** Room B on screen; the focused pane is R. */
const state: PlaceState = {
  worktreeId: wt,
  groups: ['P', 'L', 'R', 'B'].map(group),
  tabs,
  layout,
  rooms: { rooms: {}, panes: { [wt]: { left: 'L', right: 'R' } } },
  owners,
  side: { chat: 'session:b', left: 'L', right: 'R', room: true },
  focused: 'R',
  takes: () => true,
  emulator: null
}

const withEmulator: PlaceState = { ...state, tabs: [...tabs, emulator], emulator: 'emu' }
const owningEmulator: PlaceState = {
  ...withEmulator,
  owners: {
    ...owners,
    links: { ...owners.links, emu: { chat: 'session:a', by: 'user', at: 1 } }
  }
}
const landed = (pane: string, kind: Tab['contentType'] = 'browser'): PlaceState => ({
  ...state,
  landed: { pane, tab: tab('new', pane, { contentType: kind }) }
})

const shown = (home: Placement['home'], pane: string | null): Partial<Placement> => ({
  home,
  pane,
  select: true,
  action: 'create',
  by: 'user'
})

// One row per way of opening a tab (rooms-simplify.md rule 3, journeys 1 to 3).
const rows: [string, PlaceIntent, PlaceState, Partial<Placement>][] = [
  [
    'room "+" on Part 2 of room A while room B is on screen: room A, that part once it shows',
    { from: 'room-plus', chat: 'session:a', pane: 'B', kind: 'browser' },
    { ...state, side: { ...state.side!, chat: 'session:a' } },
    shown('session:a', 'B')
  ],
  [
    'room "+" on a part that is gone: the main right pane',
    { from: 'room-plus', chat: 'session:b', pane: 'gone', kind: 'terminal' },
    state,
    shown('session:b', 'R')
  ],
  [
    'room "+" of a chat that closed: blocked',
    { from: 'room-plus', chat: 'session:zz', pane: 'R', kind: 'browser' },
    state,
    { blocked: 'room-gone', select: false }
  ],
  [
    'room "+" emulator, one open in room A, asked from room B: shown in A, offers Move it here',
    { from: 'room-plus', chat: 'session:b', pane: 'R', kind: 'simulator' },
    owningEmulator,
    { action: 'reveal', tabId: 'emu', home: 'session:a', offerMove: true, pane: 'R' }
  ],
  [
    'room "+" emulator, one open in this room: shown, no offer',
    { from: 'room-plus', chat: 'session:a', pane: 'B', kind: 'simulator' },
    owningEmulator,
    { action: 'reveal', home: 'session:a', offerMove: false }
  ],
  [
    "link in room A's chat while room B was on screen: room A's, shown",
    { from: 'chat-link', chat: 'session:a' },
    landed('R'),
    shown('session:a', null)
  ],
  [
    "popup from an agent's page: the page's room, the agent's",
    { from: 'page-link', openerTabId: 'aPage' },
    state,
    { home: 'session:a', pane: 'B', by: 'agent' }
  ],
  [
    'popup from a page in Tabs: Tabs, under it',
    { from: 'page-link', openerTabId: 'loose' },
    state,
    { ...shown('tabs', 'P'), under: 'loose' }
  ],
  [
    'popup from a shared page: the room on screen',
    { from: 'page-link', openerTabId: 'shared' },
    state,
    shown('session:b', 'R')
  ],
  [
    'URL clicked in a plain terminal in Tabs: Tabs, under the terminal',
    { from: 'terminal-link', terminalTabId: 'term' },
    landed('P'),
    { home: 'tabs', under: 'term' }
  ],
  [
    'Tabs "+" on a loose page: Tabs, under it, in its pane',
    { from: 'tabs-plus', parentTabId: 'loose' },
    state,
    { ...shown('tabs', 'P'), under: 'loose' }
  ],
  [
    'Start box, new room: no owner',
    { from: 'start-box', aim: 'new-room' },
    landed('P'),
    shown('tabs', null)
  ],
  [
    "Start box aimed at a room's chat, in the background: that room, not shown",
    {
      from: 'start-box',
      aim: 'under',
      parentTabId: 'chatA',
      background: { groupId: 'B', tabId: 'aPage' }
    },
    landed('B'),
    { home: 'session:a', select: false }
  ],
  [
    "agent's page: its own room's first part, not shown",
    { from: 'agent', chat: 'session:a', kind: 'browser' },
    state,
    { home: 'session:a', pane: 'R', select: false, by: 'agent' }
  ],
  [
    "agent's terminal from a plain terminal placed in room B's side: moves out to the person's pane",
    { from: 'agent', chat: 'tab:term', kind: 'terminal' },
    { ...landed('R', 'terminal') },
    { home: 'tab:term', pane: null, move: 'P', select: false }
  ],
  [
    "a pull request's link, landed in the person's pane: that chat's room, moved to its first part",
    { from: 'pr-link', chat: 'session:a' },
    landed('P'),
    { ...shown('session:a', 'R'), move: 'R' }
  ],
  [
    "a pull request's link whose chat is gone: as if nobody asked",
    { from: 'pr-link', chat: 'session:gone' },
    landed('P'),
    shown('tabs', 'P')
  ],
  [
    "upstream emulator button from room B's chat pane: the focused part, room B's",
    { from: 'app-button', pane: 'L', kind: 'simulator' },
    state,
    shown('session:b', 'R')
  ],
  [
    "upstream emulator button from the person's pane: upstream placement, no owner",
    { from: 'app-button', pane: 'P', kind: 'simulator' },
    state,
    shown('tabs', null)
  ],
  [
    'upstream emulator button with one open in room A, asked from room B: shown, offers to move',
    { from: 'app-button', pane: 'R', kind: 'simulator' },
    owningEmulator,
    { action: 'reveal', home: 'session:a', offerMove: true }
  ],
  [
    'nothing declared, landed in a part of the room on screen: that room',
    { from: 'none' },
    landed('B'),
    shown('session:b', 'B')
  ],
  [
    "nothing declared, landed in the person's pane: Tabs",
    { from: 'none' },
    landed('P'),
    shown('tabs', 'P')
  ],
  [
    "a new chat that lands on a room's right side: its own room, moved to the chat pane",
    { from: 'start-box', aim: 'new-room' },
    landed('R', 'agent-session'),
    { home: 'tabs', move: 'L' }
  ]
]

describe('placeNewTab', () => {
  it.each(rows)('%s', (_name, intent, input, expected) => {
    expect(placeNewTab(intent, input)).toMatchObject(expected)
  })

  it("tells main where each chat's agent terminals go: its room's first part", () => {
    expect(agentTerminalHomes(state)).toEqual({ 'session:a': 'R', 'session:b': 'R' })
  })
})

describe('the pane helpers', () => {
  it('routes a tab bound for the chat pane to the right side', () => {
    expect(roomLandingPane(state.side, 'L', false)).toBe('R')
    expect(roomLandingPane(state.side, 'L', true)).toBeUndefined()
    expect(roomLandingPane(null, 'L', false)).toBeUndefined()
  })

  it("aims the Start box at a room's right side from its chat pane", () => {
    const room = { left: 'L', right: 'R' }
    expect(startBoxPane({ focused: 'L', room })).toBe('R')
    expect(startBoxPane({ focused: 'P', targetGroup: 'B', room })).toBe('B')
    expect(startBoxPane({ focused: null, room: null })).toBeNull()
  })

  it('puts an emulator in the part it was asked from, else the focused part', () => {
    const room = { rightPanes: ['R', 'B'], left: 'L', right: 'R' }
    expect(pickRoomEmulatorPane({ ...room, from: 'B', focused: 'L' })).toBe('B')
    expect(pickRoomEmulatorPane({ ...room, from: 'L', focused: 'B' })).toBe('B')
    expect(pickRoomEmulatorPane({ ...room, from: 'L', focused: null })).toBe('R')
    expect(pickRoomEmulatorPane({ ...room, from: 'P', focused: 'R' })).toBeNull()
  })
})

describe("a page room's root pane (rooms-simplify.md step 6b)", () => {
  // Room B's parent page sits in its root pane Q, on the left of the right side.
  const bRoot = tab('bRoot', 'Q')
  const rooted: PlaceState = {
    ...state,
    groups: [...state.groups, { ...group('Q'), tabOrder: ['bRoot'] }],
    tabs: [...tabs, bRoot],
    layout: {
      type: 'split',
      direction: 'horizontal',
      first: leaf('P'),
      second: {
        type: 'split',
        direction: 'horizontal',
        first: leaf('L'),
        second: { type: 'split', direction: 'horizontal', first: leaf('Q'), second: leaf('R') }
      }
    },
    rooms: {
      rooms: {
        'session:b': { on: true, ratio: 0.4, lastTabs: [], treeOpen: true, rootTabId: 'bRoot' }
      },
      panes: { [wt]: { left: 'L', right: 'R' } }
    },
    owners: {
      ...owners,
      links: { ...owners.links, bRoot: { chat: 'session:b', by: 'user', at: 1 } }
    }
  }

  it.each<[string, PlaceIntent, PlaceState, Partial<Placement>]>([
    [
      'a link in the parent page',
      { from: 'page-link', openerTabId: 'bRoot' },
      rooted,
      shown('session:b', 'R')
    ],
    [
      "the parent pane's +",
      { from: 'room-plus', chat: 'session:b', pane: 'Q', kind: 'terminal' },
      rooted,
      shown('session:b', 'R')
    ],
    [
      "the room's agent",
      { from: 'agent', chat: 'session:b', kind: 'browser' },
      rooted,
      { home: 'session:b', pane: 'R', select: false }
    ],
    [
      'a tab that landed in the root pane',
      { from: 'none' },
      { ...rooted, landed: { pane: 'Q', tab: tab('new', 'Q') } },
      { home: 'session:b', move: 'R' }
    ]
  ])('%s goes to the right pane, not the parent pane', (_name, intent, input, expected) => {
    expect(placeNewTab(intent, input)).toMatchObject(expected)
  })

  it('stops steering once the parent left its room (moved out to Tabs)', () => {
    const { bRoot: _gone, ...links } = rooted.owners.links
    const movedOut: PlaceState = { ...rooted, owners: { ...rooted.owners, links } }
    const placed = placeNewTab({ from: 'page-link', openerTabId: 'bRoot' }, movedOut)
    expect(placed).toMatchObject({ home: 'tabs' })
    expect(placed.pane).not.toBe('R')
  })
})
