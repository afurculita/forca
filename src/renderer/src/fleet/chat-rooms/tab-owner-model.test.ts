import { describe, expect, it } from 'vitest'
import {
  chatClosedTabs,
  chatOpenTabIds,
  closeOwnedTab,
  forgetChat,
  linkTabOwner,
  MAX_CLOSED_TABS_PER_WORKSPACE,
  ownerThroughTerminal,
  parseTabOwners,
  workspaceOwners,
  type TabOwnersByWorkspace
} from './tab-owner-model'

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
    ).toEqual({ wt: { links: { ok: { chat: 'tab:t1', by: 'agent', at: 1 } }, closed: [] } })
  })
})
