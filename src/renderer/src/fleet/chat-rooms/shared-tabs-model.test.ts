import { describe, expect, it } from 'vitest'
import {
  canUndoSharedClose,
  readOnlySharedPtyIds,
  shareMenuChoice,
  sharedGroupTakesRow,
  terminalCloseForRoom
} from './shared-tabs-model'

describe('shareMenuChoice', () => {
  const base = { shared: false, isChat: false, roomCount: 2, roomOnScreen: true }

  it('offers sharing for any tab once the workspace has a room, from Tabs too', () => {
    expect(shareMenuChoice(base)).toBe('share')
    expect(shareMenuChoice({ ...base, roomOnScreen: false })).toBe('share')
  })

  it('offers giving a shared tab to the room on screen', () => {
    expect(shareMenuChoice({ ...base, shared: true })).toBe('give')
    expect(shareMenuChoice({ ...base, shared: true, roomOnScreen: false })).toBeNull()
  })

  it('offers nothing for a chat, or with no room in the workspace', () => {
    expect(shareMenuChoice({ ...base, isChat: true })).toBeNull()
    expect(shareMenuChoice({ ...base, roomCount: 0 })).toBeNull()
  })
})

describe('closing a shared tab', () => {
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

describe('terminalCloseForRoom', () => {
  const tabs = [
    { id: 'u1', entityId: 'term-1', contentType: 'terminal' },
    { id: 'u2', entityId: 'term-2', contentType: 'terminal' }
  ]
  const asks = (id: string) => id === 'u1'

  it("takes ⌘W on a shared or parent terminal with one pane, by its terminal's id", () => {
    expect(terminalCloseForRoom({ tabs, terminalTabId: 'term-1', paneCount: 1, asks })).toBe('u1')
  })

  it('leaves a split pane and every other terminal to the terminal itself', () => {
    expect(terminalCloseForRoom({ tabs, terminalTabId: 'term-1', paneCount: 2, asks })).toBeNull()
    expect(terminalCloseForRoom({ tabs, terminalTabId: 'term-2', paneCount: 1, asks })).toBeNull()
    expect(terminalCloseForRoom({ tabs, terminalTabId: 'gone', paneCount: 1, asks })).toBeNull()
  })
})
