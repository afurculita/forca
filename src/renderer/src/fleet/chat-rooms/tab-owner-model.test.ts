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
  setSharedAgentsCanType,
  shareTab,
  tabParent,
  unshareTab,
  workspaceOwners,
  type ChatKey,
  type TabOwnersByWorkspace,
  type TabParentChoice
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

describe('tab parents', () => {
  const W = 'wt'
  const A: ChatKey = 'session:a'
  const B: ChatKey = 'session:b'
  const link = (
    state: TabOwnersByWorkspace,
    tabId: string,
    from?: TabParentChoice,
    chat: ChatKey = A
  ) => linkTabOwner(state, W, tabId, { chat, by: 'user', at: 1 }, from)
  const parentOf = (state: TabOwnersByWorkspace, tabId: string) =>
    workspaceOwners(state, W).links[tabId]?.from

  it('records the tab a tab was opened from, when it is a tab of the same chat', () => {
    let state = link({}, 'page')
    state = link(state, 'popup', 'page')
    expect(parentOf(state, 'popup')).toBe('page')
    expect(tabParent(workspaceOwners(state, W), 'popup')).toBe('page')
    expect(tabParent(workspaceOwners(state, W), 'page')).toBeNull()
  })

  it('puts a tab right under its chat when the parent is another chat, missing, itself or a loop', () => {
    let state = link({}, 'other', undefined, B)
    state = link(state, 'x', 'other')
    state = link(state, 'y', 'missing')
    state = link(state, 'z', 'z')
    expect(parentOf(state, 'x')).toBeUndefined()
    expect(parentOf(state, 'y')).toBeUndefined()
    expect(parentOf(state, 'z')).toBeUndefined()
    state = link(state, 'child', 'x')
    state = link(state, 'x', 'child')
    expect(parentOf(state, 'x')).toBeUndefined()
    expect(parentOf(state, 'child')).toBe('x')
  })

  it('keeps the parent on a re-link that names none, and clears it on null', () => {
    let state = link(link({}, 'page'), 'popup', 'page')
    state = link(state, 'popup')
    expect(parentOf(state, 'popup')).toBe('page')
    state = link(state, 'popup', null)
    expect(parentOf(state, 'popup')).toBeUndefined()
  })

  it('leaves the children behind when a tab moves to another chat', () => {
    let state = link({}, 'top')
    state = link(state, 'mid', 'top')
    state = link(state, 'leaf', 'mid')
    state = link(state, 'mid', undefined, B)
    expect(parentOf(state, 'mid')).toBeUndefined()
    expect(parentOf(state, 'leaf')).toBe('top')
  })

  it('moves the children of a closed tab up to its parent, and remembers its own parent', () => {
    let state = link({}, 'top')
    state = link(state, 'mid', 'top')
    state = link(state, 'leaf', 'mid')
    state = closeOwnedTab(state, W, page('mid'))
    expect(parentOf(state, 'leaf')).toBe('top')
    expect(chatClosedTabs(workspaceOwners(state, W), A)[0]?.from).toBe('top')
    state = closeOwnedTab(state, W, page('top'))
    expect(parentOf(state, 'leaf')).toBeUndefined()
  })

  it('moves children up when their parent is released or shared', () => {
    let state = link({}, 'top')
    state = link(state, 'mid', 'top')
    state = link(state, 'leaf', 'mid')
    state = releaseTabOwner(state, W, 'mid')
    expect(parentOf(state, 'leaf')).toBe('top')
    state = shareTab(state, W, 'top', 2)
    expect(parentOf(state, 'leaf')).toBeUndefined()
  })

  it('ignores a saved parent that is gone or belongs to another chat', () => {
    const owners = parseTabOwners({
      [W]: {
        links: {
          gone: { chat: A, by: 'user', at: 1, from: 'nowhere' },
          other: { chat: B, by: 'user', at: 1 },
          cross: { chat: A, by: 'user', at: 1, from: 'other' }
        }
      }
    })[W]
    expect(owners && tabParent(owners, 'gone')).toBeNull()
    expect(owners && tabParent(owners, 'cross')).toBeNull()
  })

  it('reads parents back from what it saved and drops broken ones', () => {
    let state = link({}, 'top')
    state = link(state, 'kid', 'top')
    state = closeOwnedTab(state, W, page('kid'))
    state = link(state, 'kid2', 'top')
    const back = parseTabOwners(JSON.parse(JSON.stringify(state)))
    expect(parentOf(back, 'kid2')).toBe('top')
    expect(chatClosedTabs(workspaceOwners(back, W), A)[0]?.from).toBe('top')
    const broken = parseTabOwners({
      [W]: { links: { t: { chat: A, by: 'user', at: 1, from: 3 } } }
    })
    expect(parentOf(broken, 't')).toBeUndefined()
  })
})
