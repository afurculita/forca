import { describe, expect, it } from 'vitest'
import {
  chatClosedTabs,
  chatOpenTabIds,
  closeOwnedTab,
  forgetChat,
  isSharedTab,
  linkTabOwner,
  MAX_CLOSED_TABS_PER_WORKSPACE,
  ownerThroughTerminal,
  releaseTabOwner,
  roomOfOwnedTab,
  setSharedAgentsCanType,
  shareTab,
  unshareTab,
  workspaceOwners,
  type ChatKey,
  type TabOwnersByWorkspace
} from './tab-owner-model'
import { parseTabOwners } from './tab-owner-parse'

const page = (tabId: string, closedAt = 5) => ({
  tabId,
  kind: 'browser' as const,
  title: 'Docs',
  url: 'https://example.com/docs',
  closedAt
})

describe('tab owner model', () => {
  it('keeps a closed record with the owner when an owned tab closes', () => {
    let state: TabOwnersByWorkspace = {}
    state = linkTabOwner(state, 'wt', 'b1', { chat: 'session:s1', by: 'agent', at: 1 })
    state = closeOwnedTab(state, 'wt', page('b1'))

    const owners = workspaceOwners(state, 'wt')
    expect(owners.links).toEqual({})
    expect(chatClosedTabs(owners, 'session:s1')).toEqual([
      { ...page('b1'), chat: 'session:s1', by: 'agent', openedAt: 1 }
    ])
  })

  it('takes a tab out of its chat and leaves its other tabs', () => {
    let state: TabOwnersByWorkspace = {}
    state = linkTabOwner(state, 'wt', 'b1', { chat: 'session:s1', by: 'agent', at: 1 })
    state = linkTabOwner(state, 'wt', 'b2', { chat: 'session:s1', by: 'agent', at: 2 })
    state = releaseTabOwner(state, 'wt', 'b1')
    expect(chatOpenTabIds(workspaceOwners(state, 'wt'), 'session:s1')).toEqual(['b2'])
    expect(releaseTabOwner(state, 'wt', 'b1')).toBe(state)
  })

  it('ignores a closing tab that has no owner', () => {
    const state = linkTabOwner({}, 'wt', 'b1', { chat: 'tab:t1', by: 'user', at: 1 })
    expect(closeOwnedTab(state, 'wt', page('other'))).toBe(state)
  })

  it('drops only the deleted chat, in every workspace', () => {
    let state: TabOwnersByWorkspace = {}
    state = linkTabOwner(state, 'wt', 'b1', { chat: 'session:gone', by: 'agent', at: 1 })
    state = linkTabOwner(state, 'wt', 'b2', { chat: 'session:kept', by: 'agent', at: 2 })
    state = linkTabOwner(state, 'other', 'b3', { chat: 'session:gone', by: 'user', at: 3 })
    state = closeOwnedTab(state, 'other', page('b3'))

    state = forgetChat(state, 'session:gone')

    expect(chatOpenTabIds(workspaceOwners(state, 'wt'), 'session:kept')).toEqual(['b2'])
    expect(chatOpenTabIds(workspaceOwners(state, 'wt'), 'session:gone')).toEqual([])
    expect(workspaceOwners(state, 'other').closed).toEqual([])
  })

  it("gives a tab opened from a room's terminal to the room, not to the terminal", () => {
    const state = linkTabOwner({}, 'wt', 't1', { chat: 'session:room', by: 'user', at: 1 })
    const owners = workspaceOwners(state, 'wt')
    expect(ownerThroughTerminal(owners, 'tab:t1', false)).toBe('session:room')
    // A terminal shown as a chat keeps what it opens; so do an unowned terminal and a native chat.
    expect(ownerThroughTerminal(owners, 'tab:t1', true)).toBe('tab:t1')
    expect(ownerThroughTerminal(owners, 'tab:t2', false)).toBe('tab:t2')
    expect(ownerThroughTerminal(owners, 'session:s1', false)).toBe('session:s1')
  })

  it('keeps only the newest closed records', () => {
    let state: TabOwnersByWorkspace = {}
    for (let index = 0; index < MAX_CLOSED_TABS_PER_WORKSPACE + 5; index += 1) {
      state = linkTabOwner(state, 'wt', `b${index}`, { chat: 'tab:t1', by: 'agent', at: index })
      state = closeOwnedTab(state, 'wt', page(`b${index}`, index))
    }
    const closed = workspaceOwners(state, 'wt').closed
    expect(closed).toHaveLength(MAX_CLOSED_TABS_PER_WORKSPACE)
    expect(closed[0]?.tabId).toBe('b5')
  })

  it('reads back what it saved and drops broken entries', () => {
    let state: TabOwnersByWorkspace = {}
    state = linkTabOwner(state, 'wt', 'b1', { chat: 'session:s1', by: 'agent', at: 1 })
    state = linkTabOwner(state, 'wt', 'b2', { chat: 'tab:t1', by: 'user', at: 2 })
    state = closeOwnedTab(state, 'wt', page('b2'))
    const saved: unknown = JSON.parse(JSON.stringify(state))
    expect(parseTabOwners(saved)).toEqual(state)

    expect(
      parseTabOwners({
        wt: {
          links: {
            ok: { chat: 'tab:t1', by: 'agent', at: 1 },
            bad: { chat: 'room:x', by: 'agent', at: 1 }
          },
          closed: [
            { tabId: 'c', chat: 'session:', by: 'agent', kind: 'browser', title: '', closedAt: 1 }
          ]
        },
        broken: 'nope'
      })
    ).toEqual({
      wt: { links: { ok: { chat: 'tab:t1', by: 'agent', at: 1 } }, closed: [], shared: {} }
    })
  })
})

describe('shared tabs', () => {
  const owned = (): TabOwnersByWorkspace =>
    linkTabOwner({}, 'wt', 'b1', { chat: 'session:s1', by: 'agent', at: 1 })

  it('lets agents type into a shared terminal, keeps it through a reload, and only while shared', () => {
    const shared = shareTab(owned(), 'wt', 'b1', 9)
    const on = setSharedAgentsCanType(shared, 'wt', 'b1', true)
    expect(workspaceOwners(on, 'wt').shared.b1).toEqual({
      at: 9,
      from: 'session:s1',
      agentsCanType: true
    })
    expect(workspaceOwners(parseTabOwners(on), 'wt').shared.b1?.agentsCanType).toBe(true)
    expect(setSharedAgentsCanType(on, 'wt', 'b1', true)).toBe(on)
    expect(workspaceOwners(setSharedAgentsCanType(on, 'wt', 'b1', false), 'wt').shared.b1).toEqual({
      at: 9,
      from: 'session:s1'
    })
    // Not shared: nothing to change.
    expect(setSharedAgentsCanType(owned(), 'wt', 'b1', true)).toEqual(owned())
  })

  it('takes the chat link away and remembers it', () => {
    const state = shareTab(owned(), 'wt', 'b1', 9)
    const owners = workspaceOwners(state, 'wt')
    expect(owners.links).toEqual({})
    expect(owners.shared).toEqual({ b1: { at: 9, from: 'session:s1' } })
    expect(isSharedTab(owners, 'b1')).toBe(true)
    // Sharing twice changes nothing.
    expect(shareTab(state, 'wt', 'b1', 10)).toBe(state)
  })

  it('shares a tab with no owner', () => {
    const owners = workspaceOwners(shareTab({}, 'wt', 'loose', 3), 'wt')
    expect(owners.shared).toEqual({ loose: { at: 3 } })
  })

  it('ends sharing when a chat takes the tab', () => {
    const shared = shareTab(owned(), 'wt', 'b1', 9)
    const state = linkTabOwner(shared, 'wt', 'b1', { chat: 'session:s2', by: 'user', at: 11 })
    const owners = workspaceOwners(state, 'wt')
    expect(owners.shared).toEqual({})
    expect(owners.links.b1?.chat).toBe('session:s2')
  })

  it('unshares without giving the tab an owner', () => {
    const state = unshareTab(shareTab(owned(), 'wt', 'b1', 9), 'wt', 'b1')
    expect(workspaceOwners(state, 'wt')).toEqual({ links: {}, closed: [], shared: {} })
  })

  it('closes a shared tab in every room, with no closed record', () => {
    const state = closeOwnedTab(shareTab(owned(), 'wt', 'b1', 9), 'wt', page('b1'))
    expect(workspaceOwners(state, 'wt')).toEqual({ links: {}, closed: [], shared: {} })
  })

  it('keeps shared tabs when other tabs close or a chat is deleted', () => {
    let state = linkTabOwner(owned(), 'wt', 'b2', { chat: 'session:s1', by: 'agent', at: 2 })
    state = shareTab(state, 'wt', 'b1', 9)
    state = closeOwnedTab(state, 'wt', page('b2'))
    expect(workspaceOwners(state, 'wt').shared).toEqual({ b1: { at: 9, from: 'session:s1' } })
    state = forgetChat(state, 'session:s1')
    const owners = workspaceOwners(state, 'wt')
    expect(owners.shared).toEqual({ b1: { at: 9 } })
    expect(owners.closed).toEqual([])
  })

  it('reads shared tabs back, and a link wins over a share of the same tab', () => {
    expect(
      parseTabOwners({
        wt: {
          links: { both: { chat: 'tab:t1', by: 'user', at: 1 } },
          closed: [],
          shared: {
            s1: { at: 4, from: 'session:s9' },
            s2: { at: 5, from: 'room:x' },
            both: { at: 6 },
            bad: { from: 'session:s9' }
          }
        }
      })
    ).toEqual({
      wt: {
        links: { both: { chat: 'tab:t1', by: 'user', at: 1 } },
        closed: [],
        shared: { s1: { at: 4, from: 'session:s9' }, s2: { at: 5 } }
      }
    })
  })
})

describe('flat links (rooms-simplify step 6)', () => {
  const W = 'wt'
  const A: ChatKey = 'session:a'

  it('drops an old saved "opened from" on read, for open and closed tabs', () => {
    const owners = parseTabOwners({
      [W]: {
        links: { kid: { chat: A, by: 'user', at: 1, from: 'top' } },
        closed: [{ ...page('gone'), chat: A, by: 'user', from: 'top' }]
      }
    })[W]
    expect(owners?.links.kid).toEqual({ chat: A, by: 'user', at: 1 })
    expect(owners && chatClosedTabs(owners, A)[0]).not.toHaveProperty('from')
  })

  it('closing, releasing or sharing a tab leaves the other tabs as they were', () => {
    let state: TabOwnersByWorkspace = {}
    for (const id of ['top', 'mid', 'leaf']) {
      state = linkTabOwner(state, W, id, { chat: A, by: 'user', at: 1 })
    }
    state = closeOwnedTab(state, W, page('mid'))
    state = releaseTabOwner(state, W, 'top')
    expect(workspaceOwners(state, W).links).toEqual({ leaf: { chat: A, by: 'user', at: 1 } })
    state = shareTab(state, W, 'leaf', 2)
    expect(workspaceOwners(state, W).links).toEqual({})
  })
})

describe('roomOfOwnedTab', () => {
  const a: ChatKey = 'session:a'
  const b: ChatKey = 'session:b'
  let state: TabOwnersByWorkspace = {}
  state = linkTabOwner(state, 'wt', 'page-b', { chat: b, by: 'user', at: 1 })
  state = linkTabOwner(state, 'wt', 'page-plain', { chat: 'session:plain', by: 'user', at: 1 })
  state = linkTabOwner(state, 'wt', 'shared', { chat: b, by: 'user', at: 1 })
  state = shareTab(state, 'wt', 'shared', 2)
  const owners = workspaceOwners(state, 'wt')
  const isRoom = (chat: ChatKey): boolean => chat !== 'session:plain'

  it("a room's tab lives in that room, whichever room is on screen", () => {
    expect(roomOfOwnedTab(owners, 'page-b', isRoom, a)).toBe(b)
  })

  it('a Shared tab lives in the room on screen', () => {
    expect(roomOfOwnedTab(owners, 'shared', isRoom, a)).toBe(a)
    expect(roomOfOwnedTab(owners, 'shared', isRoom, null)).toBeNull()
  })

  it('a Tabs tab, or a tab of a chat that is not a room, lives in no room', () => {
    expect(roomOfOwnedTab(owners, 'loose', isRoom, a)).toBeNull()
    expect(roomOfOwnedTab(owners, 'page-plain', isRoom, a)).toBeNull()
  })
})
