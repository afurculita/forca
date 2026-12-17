import { describe, expect, it } from 'vitest'
import { roomTabMoves } from './room-tab-homes-model'
import { setSharedHomes } from './shared-tab-home'
import type { TabOwnerLink, TabOwnersByWorkspace } from './tab-owner-model'

const base = {
  chat: 'tab:b',
  mainRight: 'R',
  rightPanes: ['R', 'B'],
  links: {}
}

describe('shared tabs when a room comes on screen', () => {
  it('brings a shared tab out of a pane this room leaves out, and remembers that pane', () => {
    expect(
      roomTabMoves({
        ...base,
        tabs: [{ id: 'dev', groupId: 'B' }],
        shared: { dev: { at: 1 } },
        hidden: new Set(['B'])
      })
    ).toEqual({ moves: [{ tabId: 'dev', groupId: 'R' }], homes: { dev: 'B' } })
  })

  it('takes it back home once the room shows that pane again', () => {
    expect(
      roomTabMoves({
        ...base,
        chat: 'tab:a',
        tabs: [{ id: 'dev', groupId: 'R' }],
        shared: { dev: { at: 1, home: 'B' } },
        hidden: new Set()
      })
    ).toEqual({ moves: [{ tabId: 'dev', groupId: 'B' }], homes: { dev: null } })
  })

  it('stays put while home is still hidden, and forgets a home that is gone', () => {
    const tabs = [{ id: 'dev', groupId: 'R' }]
    const shared = { dev: { at: 1, home: 'B' } }
    expect(roomTabMoves({ ...base, tabs, shared, hidden: new Set(['B']) })).toEqual({
      moves: [],
      homes: {}
    })
    expect(roomTabMoves({ ...base, rightPanes: ['R'], tabs, shared, hidden: new Set() })).toEqual({
      moves: [],
      homes: { dev: null }
    })
  })

  it('moves the room’s own tab out of a hidden pane, and leaves other rooms’ tabs alone', () => {
    expect(
      roomTabMoves({
        ...base,
        tabs: [
          { id: 'mine', groupId: 'B' },
          { id: 'theirs', groupId: 'B' }
        ],
        shared: {},
        links: {
          mine: { chat: 'tab:b', by: 'user', at: 1 },
          theirs: { chat: 'tab:a', by: 'user', at: 1 }
        },
        hidden: new Set(['B'])
      }).moves
    ).toEqual([{ tabId: 'mine', groupId: 'R' }])
  })

  it('a room gathers its own tabs from panes outside its right side, but not chats', () => {
    const links: Record<string, TabOwnerLink> = {
      stray: { chat: 'tab:b', by: 'user', at: 1 },
      inRoom: { chat: 'tab:b', by: 'user', at: 2 },
      subChat: { chat: 'tab:b', by: 'user', at: 3 },
      theirs: { chat: 'tab:a', by: 'user', at: 4 }
    }
    const input = {
      ...base,
      links,
      tabs: [
        { id: 'stray', groupId: 'X' },
        { id: 'inRoom', groupId: 'B' },
        { id: 'subChat', groupId: 'X', chat: true },
        { id: 'theirs', groupId: 'X' }
      ],
      shared: {},
      hidden: new Set<string>()
    }
    expect(roomTabMoves({ ...input, room: true }).moves).toEqual([{ tabId: 'stray', groupId: 'R' }])
    // A plain chat's side leaves them where they are.
    expect(roomTabMoves(input).moves).toEqual([])
  })

  it('saves and clears homes on shared tabs only', () => {
    const state: TabOwnersByWorkspace = {
      wt: { links: {}, closed: [], shared: { dev: { at: 1, agentsCanType: true } } }
    }
    const homed = setSharedHomes(state, 'wt', { dev: 'B', other: 'B' })
    expect(homed.wt?.shared).toEqual({ dev: { at: 1, agentsCanType: true, home: 'B' } })
    expect(setSharedHomes(homed, 'wt', { dev: null }).wt?.shared).toEqual({
      dev: { at: 1, agentsCanType: true }
    })
    expect(setSharedHomes(state, 'wt', { dev: null })).toBe(state)
  })
})
