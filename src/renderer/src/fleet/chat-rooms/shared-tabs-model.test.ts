import { describe, expect, it } from 'vitest'
import {
  canUndoSharedClose,
  readOnlySharedPtyIds,
  shareDropIntent,
  shareMenuChoice,
  sharedGroupTakesRow,
  sharedSlotIds,
  stripTabIds
} from './shared-tabs-model'
import { roomSharedSlots } from './use-room-shared-strip'

describe('shareMenuChoice', () => {
  it('offers sharing for a tab in the right pane of the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: false })).toBe('share')
  })

  it('offers giving a shared tab back to the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: true })).toBe('give')
  })

  it('offers nothing with no room on screen, or for a tab in another pane', () => {
    expect(shareMenuChoice({ roomRight: null, tabGroupId: 'g2', shared: false })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g1', shared: true })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: undefined, shared: false })).toBeNull()
  })
})

describe('shared section in the strip', () => {
  const items = [
    { id: 'v-a', unifiedTabId: 'a' },
    { id: 'v-b', unifiedTabId: 'b' },
    { id: 'v-c', unifiedTabId: 'c' }
  ]

  it('finds the slots of shared tabs by their unified id', () => {
    expect(sharedSlotIds(items, new Set(['a', 'c']))).toEqual(['v-a', 'v-c'])
    expect(sharedSlotIds(items, new Set())).toEqual([])
  })

  it('marks the last shared slot as the end of the section', () => {
    expect([...roomSharedSlots(['v-a', 'v-b'])]).toEqual([
      ['v-a', 'mid'],
      ['v-b', 'end']
    ])
  })

  it('leaves shared tabs out of a folded strip only', () => {
    const shared = { a: { at: 1 } }
    expect(stripTabIds(['a', 'b'], shared, false)).toEqual(['a', 'b'])
    expect(stripTabIds(['a', 'b'], shared, true)).toEqual(['b'])
  })

  it('offers Undo after closing a shared page or file, not a terminal', () => {
    expect(canUndoSharedClose('browser')).toBe(true)
    expect(canUndoSharedClose('editor')).toBe(true)
    expect(canUndoSharedClose('terminal')).toBe(false)
  })
})

describe('sharedGroupTakesRow', () => {
  const links = { own: { chat: 'session:a' }, other: { chat: 'session:b' } }
  const row = (tabId: string, shared = false, worktreeId = 'w') => ({ worktreeId, tabId, shared })

  it("takes only this room's own rows", () => {
    expect(sharedGroupTakesRow(row('own'), 'w', 'session:a', links)).toBe(true)
  })

  it("ignores a loose row, another room's row, a shared row and another workspace's row", () => {
    expect(sharedGroupTakesRow(row('loose'), 'w', 'session:a', links)).toBe(false)
    expect(sharedGroupTakesRow(row('other'), 'w', 'session:a', links)).toBe(false)
    expect(sharedGroupTakesRow(row('own', true), 'w', 'session:a', links)).toBe(false)
    expect(sharedGroupTakesRow(row('own', false, 'x'), 'w', 'session:a', links)).toBe(false)
  })
})

describe('shareDropIntent', () => {
  it('shares a room tab dropped on the section icon or a shared tab', () => {
    expect(shareDropIntent(false, { kind: 'section' })).toBe('share')
    expect(shareDropIntent(false, { kind: 'tab', shared: true })).toBe('share')
  })

  it('gives a shared tab dropped among the room tabs to the room', () => {
    expect(shareDropIntent(true, { kind: 'tab', shared: false })).toBe('give')
  })

  it('keeps a tab as it was inside its own section or outside the strip', () => {
    expect(shareDropIntent(true, { kind: 'tab', shared: true })).toBeNull()
    expect(shareDropIntent(true, { kind: 'section' })).toBeNull()
    expect(shareDropIntent(false, { kind: 'tab', shared: false })).toBeNull()
    expect(shareDropIntent(false, null)).toBeNull()
  })
})

describe('readOnlySharedPtyIds', () => {
  const tabs = {
    wt: [
      { id: 't1', entityId: 't1', contentType: 'terminal' },
      { id: 't2', entityId: 't2', contentType: 'terminal' },
      { id: 'p1', entityId: 'b1', contentType: 'browser' }
    ]
  }
  const ptys = { t1: ['pty-b', 'pty-a'], t2: ['pty-c'] }

  it('lists shared terminals agents may only read, by PTY id', () => {
    const owners = { wt: { shared: { t1: {}, p1: {} } }, other: { shared: {} } }
    expect([...readOnlySharedPtyIds(owners, tabs, ptys)]).toEqual([['wt', ['pty-a', 'pty-b']]])
  })

  it('leaves out terminals the person opened to agents, and tabs that are gone', () => {
    const owners = { wt: { shared: { t1: { agentsCanType: true as const }, gone: {} } } }
    expect(readOnlySharedPtyIds(owners, tabs, ptys).size).toBe(0)
  })
})
