import { describe, expect, it } from 'vitest'
import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  canMoveIntoChat,
  canMoveOutOfRoom,
  moveInPane,
  strayRoomTabs,
  moveOutTarget,
  moveToChatChoices
} from './room-move-model'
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

// Person's pane P | room: chat list L | right side R above bottom B.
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

const chatA = tab('chatA', 'L', { contentType: 'agent-session', entityId: 'a', label: 'Fix it' })
const chatB = tab('chatB', 'L', { contentType: 'agent-session', entityId: 'b', label: 'Notes' })
const shell = tab('shell', 'P', { contentType: 'terminal' })
const page = tab('page', 'P')
const roomPage = tab('roomPage', 'R')
const tabs = [chatA, chatB, shell, page, roomPage]

const owners: WorkspaceTabOwners = {
  links: { roomPage: { chat: 'session:a', by: 'agent', at: 1 } },
  closed: [],
  shared: { sharedPage: { at: 2 } }
} as WorkspaceTabOwners
const rooms = { rooms: {} }

const homeInput = {
  worktreeId: wt,
  groups: ['P', 'L', 'R', 'B'].map(group),
  tabs,
  layout,
  rooms: { rooms: {}, panes: { [wt]: { left: 'L', right: 'R' } } },
  owners,
  takesKind: () => true
}

describe('who can move where', () => {
  it("moves the person's things and another room's things into a chat", () => {
    const can = (tabId: string, chat: 'session:a' | 'session:b') =>
      canMoveIntoChat({ tabs, owners, rooms, tabId, chat })
    expect(can('page', 'session:a')).toBe(true)
    expect(can('roomPage', 'session:b')).toBe(true)
    // Already there, a chat itself, or gone: no move.
    expect(can('roomPage', 'session:a')).toBe(false)
    expect(can('chatB', 'session:a')).toBe(false)
    expect(can('missing', 'session:a')).toBe(false)
  })

  it('never moves a terminal shown as a chat, or a terminal into itself', () => {
    const asChat = tab('shell', 'P', { contentType: 'terminal', viewMode: 'chat' } as Partial<Tab>)
    const all = [chatA, asChat]
    expect(canMoveIntoChat({ tabs: all, owners, rooms, tabId: 'shell', chat: 'session:a' })).toBe(
      false
    )
    expect(canMoveIntoChat({ tabs, owners, rooms, tabId: 'shell', chat: 'tab:shell' })).toBe(false)
  })

  it('moves out what a chat owns or what is shared with every room', () => {
    expect(canMoveOutOfRoom(owners, 'roomPage')).toBe(true)
    expect(canMoveOutOfRoom(owners, 'sharedPage')).toBe(true)
    expect(canMoveOutOfRoom(owners, 'page')).toBe(false)
  })
})

describe('"Move to chat…" lists the chats', () => {
  it("lists the workspace's chats by title, leaving out the one that owns the tab", () => {
    const choices = (tabId: string) =>
      moveToChatChoices({ tabs, owners, rooms, tabId, titleOf: (entry) => entry.label })
    expect(choices('page')).toEqual([
      { chat: 'session:a', chatTabId: 'chatA', title: 'Fix it' },
      { chat: 'session:b', chatTabId: 'chatB', title: 'Notes' }
    ])
    expect(choices('roomPage').map((entry) => entry.chat)).toEqual(['session:b'])
  })

  it('lists a terminal made a room, but not a plain terminal', () => {
    const roomed = {
      rooms: { 'tab:shell': { on: true, ratio: 0.5, lastTabs: [], treeOpen: true } }
    }
    const list = (r: Parameters<typeof moveToChatChoices>[0]['rooms']) =>
      moveToChatChoices({ tabs, owners, rooms: r, tabId: 'page', titleOf: (e) => e.id }).map(
        (entry) => entry.chat
      )
    expect(list(rooms)).not.toContain('tab:shell')
    expect(list(roomed)).toContain('tab:shell')
  })
})

describe('where a moved tab goes', () => {
  it("goes to the end of the room's first right-side part when the room is laid out", () => {
    expect(moveInPane(homeInput, 'session:b', page)).toBe('R')
  })

  it("stays when it already sits on the room's right side, or the room isn't laid out", () => {
    expect(moveInPane(homeInput, 'session:b', roomPage)).toBeNull()
    // Its part then holds a tab of this room, so the room draws that part.
    expect(moveInPane(homeInput, 'session:b', tab('x', 'B'))).toBeNull()
    const noRoom = { ...homeInput, rooms: { rooms: {}, panes: {} } }
    expect(moveInPane(noRoom, 'session:b', page)).toBeNull()
  })

  it("goes out of the room's panes to the person's own pane, or a new one beside the room", () => {
    const panes = { left: 'L', right: 'R' }
    expect(moveOutTarget(layout, panes)).toEqual({ pane: 'P' })
    expect(moveOutTarget(undefined, panes)).toBeNull()
    // The room fills the whole workspace: a new pane goes beside its split.
    const roomOnly: TabGroupLayoutNode = {
      type: 'split',
      direction: 'horizontal',
      first: leaf('L'),
      second: { type: 'split', direction: 'vertical', first: leaf('R'), second: leaf('B') }
    }
    expect(moveOutTarget(roomOnly, panes)).toEqual({ beside: { first: 'L', last: 'B' } })
    // No clean room split: every pane is drawn, so the tabs stay.
    expect(moveOutTarget(leaf('R'), panes)).toBeNull()
  })
})

describe('a room gathers its own tabs', () => {
  it("takes its own tabs from outside its right side, never chats or other rooms' tabs", () => {
    const links = { a: { chat: 'session:a' }, b: { chat: 'session:b' }, c: { chat: 'session:a' } }
    const tabs = [
      { id: 'a', groupId: 'P' },
      { id: 'b', groupId: 'P' },
      { id: 'c', groupId: 'B' },
      { id: 'chat', groupId: 'P', chat: true }
    ]
    expect(strayRoomTabs({ tabs, links, chat: 'session:a', rightPanes: ['R', 'B'] })).toEqual(['a'])
  })
})
