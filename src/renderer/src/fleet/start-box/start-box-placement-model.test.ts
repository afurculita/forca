import { describe, expect, it } from 'vitest'
import type { TabOwnerLink } from '../chat-rooms/tab-owner-model'
import {
  START_BOX_PLACEMENT_MS,
  livePlacement,
  placeStartBoxTab,
  startBoxPane,
  type StartBoxPlacement
} from './start-box-placement-model'

const under = (parentTabId: string): StartBoxPlacement => ({
  worktreeId: 'w1',
  mode: 'under',
  parentTabId,
  at: 1000
})
const NEW_ROOM: StartBoxPlacement = { worktreeId: 'w1', mode: 'new-room', at: 1000 }

const page = { id: 'page-1', entityId: 'page-1', contentType: 'browser' } as const
const terminal = { id: 'term-1', entityId: 'term-1', contentType: 'terminal' } as const
const chat = { id: 'chat-1', entityId: 's1', contentType: 'agent-session' } as const
const shownPage = { id: 'page-0', entityId: 'page-0', contentType: 'browser' } as const

const roomLink = (from?: string): TabOwnerLink => ({
  chat: 'session:s1',
  by: 'user',
  at: 1,
  ...(from ? { from } : {})
})

describe('livePlacement', () => {
  it('keeps a pick for its own workspace and only for a short while', () => {
    const placement = under('page-0')
    expect(livePlacement(placement, 'w1', 1000 + START_BOX_PLACEMENT_MS - 1)).toBe(placement)
    expect(livePlacement(placement, 'w1', 1000 + START_BOX_PLACEMENT_MS)).toBeNull()
    expect(livePlacement(placement, 'w2', 1001)).toBeNull()
    expect(livePlacement(null, 'w1', 1001)).toBeNull()
  })
})

describe('placeStartBoxTab', () => {
  it('leaves an agent chat alone: a chat is a room of its own', () => {
    expect(
      placeStartBoxTab({
        placement: under('page-0'),
        tab: chat,
        parentTab: shownPage,
        links: { 'page-0': roomLink() },
        parentShared: false
      })
    ).toEqual({ kind: 'own-room' })
  })

  it('leaves a view alone when ⌥ asked for a new room', () => {
    expect(
      placeStartBoxTab({
        placement: NEW_ROOM,
        tab: page,
        parentTab: undefined,
        links: { 'page-0': roomLink() },
        parentShared: false
      })
    ).toEqual({ kind: 'own-room' })
  })

  it('puts a view under a room view, in that room', () => {
    expect(
      placeStartBoxTab({
        placement: under('page-0'),
        tab: terminal,
        parentTab: shownPage,
        links: { 'page-0': roomLink() },
        parentShared: false
      })
    ).toEqual({ kind: 'link', chat: 'session:s1', from: 'page-0' })
  })

  it('puts a view right under the chat when the chat is on screen', () => {
    expect(
      placeStartBoxTab({
        placement: under('chat-1'),
        tab: page,
        parentTab: chat,
        links: {},
        parentShared: false
      })
    ).toEqual({ kind: 'link', chat: 'session:s1', from: null })
  })

  it('treats a terminal as a room chat only once it owns views', () => {
    const termLink: TabOwnerLink = { chat: 'tab:term-1', by: 'agent', at: 1 }
    const termRoom = { 'page-0': termLink }
    expect(
      placeStartBoxTab({
        placement: under('term-1'),
        tab: page,
        parentTab: terminal,
        links: termRoom,
        parentShared: false
      })
    ).toEqual({ kind: 'link', chat: 'tab:term-1', from: null })
    expect(
      placeStartBoxTab({
        placement: under('term-1'),
        tab: page,
        parentTab: terminal,
        links: {},
        parentShared: false
      })
    ).toEqual({ kind: 'loose', parent: 'term-1' })
  })

  it('puts a view under a view no chat owns', () => {
    expect(
      placeStartBoxTab({
        placement: under('page-0'),
        tab: terminal,
        parentTab: shownPage,
        links: {},
        parentShared: false
      })
    ).toEqual({ kind: 'loose', parent: 'page-0' })
  })

  it('falls back to the room rules when the view is gone, shared, or the tab itself', () => {
    const base = { placement: under('page-0'), tab: terminal, links: {} }
    expect(placeStartBoxTab({ ...base, parentTab: undefined, parentShared: false })).toEqual({
      kind: 'default'
    })
    expect(placeStartBoxTab({ ...base, parentTab: shownPage, parentShared: true })).toEqual({
      kind: 'default'
    })
    expect(
      placeStartBoxTab({ ...base, tab: shownPage, parentTab: shownPage, parentShared: false })
    ).toEqual({ kind: 'default' })
  })
})

describe('startBoxPane', () => {
  const room = { left: 'chat-pane', right: 'view-pane' }
  it('uses the focused pane, or the picked row pane', () => {
    expect(startBoxPane({ focused: 'p1', room: null })).toBe('p1')
    expect(startBoxPane({ focused: 'p1', targetGroup: 'p2', room: null })).toBe('p2')
    expect(startBoxPane({ focused: null, room: null })).toBeNull()
  })
  it('sends what a room chat pane would get to the room right side', () => {
    expect(startBoxPane({ focused: 'chat-pane', room })).toBe('view-pane')
    expect(startBoxPane({ focused: 'view-pane', room })).toBe('view-pane')
    expect(startBoxPane({ focused: 'view-pane', targetGroup: 'chat-pane', room })).toBe('view-pane')
  })
})
