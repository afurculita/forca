import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { newChatRoomEntry } from './chat-room-model'
import { roomRootPane, rootPlacement, validRoomRoot } from './room-root-model'
import { roomRootIds, roomsWithLostRoot } from './room-root-panes'
import type { ChatKey } from './tab-owner-model'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const split = (first: TabGroupLayoutNode, second: TabGroupLayoutNode): TabGroupLayoutNode => ({
  type: 'split',
  direction: 'horizontal',
  first,
  second
})
const panes = { left: 'L', right: 'R' }
// The chats on the left; the root pane P, then the right pane R.
const layout = split(leaf('L'), split(leaf('P'), leaf('R')))
const roots = new Set(['page', 'other'])

describe('validRoomRoot', () => {
  const chat: ChatKey = 'tab:chat'
  const data = { rooms: { [chat]: { ...newChatRoomEntry(), rootTabId: 'page' } } }
  const links = { page: { chat } }
  const tabs = [{ id: 'page' }]

  it("is the room's saved parent while the room is on, owns it and it is open", () => {
    expect(validRoomRoot({ data, chat, links, tabs })).toBe('page')
  })

  it('is null when the room is off, the parent is closed or another chat owns it', () => {
    const off = { rooms: { [chat]: { ...data.rooms[chat], on: false } } }
    expect(validRoomRoot({ data: off, chat, links, tabs })).toBeNull()
    expect(validRoomRoot({ data, chat, links, tabs: [] })).toBeNull()
    const other: ChatKey = 'tab:b'
    expect(validRoomRoot({ data, chat, links: { page: { chat: other } }, tabs })).toBeNull()
    expect(validRoomRoot({ data: { rooms: {} }, chat, links, tabs })).toBeNull()
  })
})

describe('roomRootPane', () => {
  it('is the right-side part that holds the parent, never the right pane', () => {
    expect(roomRootPane(layout, panes, 'P')).toBe('P')
    expect(roomRootPane(layout, panes, 'R')).toBeNull()
    expect(roomRootPane(layout, panes, 'L')).toBeNull()
    expect(roomRootPane(layout, panes, undefined)).toBeNull()
  })
})

describe('rootPlacement', () => {
  const place = (
    rootGroup: string,
    groups: { id: string; tabOrder: string[] }[],
    tree: TabGroupLayoutNode = layout
  ) =>
    rootPlacement({
      layout: tree,
      panes,
      groups,
      root: { id: 'page', groupId: rootGroup },
      roots
    })

  it('stays in a root pane', () => {
    const groups = [
      { id: 'P', tabOrder: ['other', 'page'] },
      { id: 'R', tabOrder: ['t1'] }
    ]
    expect(place('P', groups)).toEqual({ kind: 'stay' })
  })

  it("moves into the workspace's root pane", () => {
    const groups = [
      { id: 'P', tabOrder: ['other'] },
      { id: 'R', tabOrder: ['t1', 'page'] }
    ]
    expect(place('R', groups)).toEqual({ kind: 'move', to: 'P' })
  })

  it('makes the right pane the root pane when it holds only parents', () => {
    const groups = [{ id: 'R', tabOrder: ['page'] }]
    expect(place('R', groups, split(leaf('L'), leaf('R')))).toEqual({ kind: 'repoint' })
    // The right pane closed and the root pane took its place.
    const others = [
      { id: 'R', tabOrder: ['other'] },
      { id: 'X', tabOrder: ['page', 'x'] }
    ]
    expect(place('X', others, split(leaf('L'), leaf('R')))).toEqual({ kind: 'repoint' })
  })

  it("makes a root pane left of the right side's first part otherwise", () => {
    const groups = [
      { id: 'R', tabOrder: ['t1', 'page'] },
      { id: 'X', tabOrder: ['x'] }
    ]
    expect(place('R', groups, split(leaf('L'), leaf('R')))).toEqual({
      kind: 'split',
      beside: 'R'
    })
    // From the person's own pane, outside the room.
    expect(place('X', groups, split(leaf('L'), leaf('R')))).toEqual({
      kind: 'split',
      beside: 'R'
    })
  })

  it('leaves a part that holds other tabs too', () => {
    const groups = [
      { id: 'P', tabOrder: ['page', 't2'] },
      { id: 'R', tabOrder: ['t1'] }
    ]
    expect(place('P', groups)).toEqual({ kind: 'split', beside: 'P' })
  })
})

describe("a room's parent that leaves the room", () => {
  const entry = { ...newChatRoomEntry(), on: true }
  const data = {
    rooms: {
      'tab:a': { ...entry, rootTabId: 'pageA' },
      'tab:b': { ...entry, rootTabId: 'pageB' },
      'tab:off': { ...entry, on: false, rootTabId: 'pageOff' }
    }
  }

  it('counts as a parent only while its room is on and its chat owns it', () => {
    const links: Record<string, { chat: ChatKey }> = {
      pageA: { chat: 'tab:a' },
      pageB: { chat: 'tab:a' },
      pageOff: { chat: 'tab:off' }
    }
    expect([...roomRootIds(data, links)]).toEqual(['pageA'])
  })

  it('is forgotten when its chat stops owning it, not when its link is yet to come', () => {
    const before = (_chat: string, tabId: string) => tabId !== 'pageOff'
    const now = (chat: string, tabId: string) => chat === 'tab:a' && tabId === 'pageA'
    expect(roomsWithLostRoot(data, before, now)).toEqual(['tab:b'])
    expect(
      roomsWithLostRoot(
        data,
        () => false,
        () => false
      )
    ).toEqual([])
  })
})
