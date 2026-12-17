import { describe, expect, it } from 'vitest'
import { branchLinks, branchLooseLinks, chatBranch, releaseBranch } from './room-branch-model'
import type { ChatKey, TabOwnerLink, WorkspaceTabOwners } from './tab-owner-model'

const A: ChatKey = 'session:a'
const B: ChatKey = 'session:b'

function owners(links: Record<string, TabOwnerLink>): WorkspaceTabOwners {
  return { links, closed: [], shared: {} }
}

// p1 ─ p2 ─ p4, p1 ─ p3; t sits right under the chat; o is another chat's.
const room = owners({
  p1: { chat: A, by: 'user', at: 1 },
  p2: { chat: A, by: 'agent', at: 2, from: 'p1' },
  p3: { chat: A, by: 'user', at: 3, from: 'p1' },
  p4: { chat: A, by: 'agent', at: 4, from: 'p2' },
  t: { chat: A, by: 'user', at: 5 },
  o: { chat: B, by: 'user', at: 6, from: 'p1' }
})

describe('room branches', () => {
  it('lists a view and the views under it, parents first', () => {
    expect(chatBranch(room, A, 'p1')).toEqual(['p1', 'p2', 'p3', 'p4'])
    expect(chatBranch(room, A, 'p2')).toEqual(['p2', 'p4'])
    expect(chatBranch(room, A, 't')).toEqual(['t'])
    // Not this chat's view: no branch.
    expect(chatBranch(room, B, 'p1')).toEqual([])
  })

  it('keeps the shape as loose links, the top with no parent', () => {
    expect(branchLooseLinks(room, chatBranch(room, A, 'p1'))).toEqual([
      { tabId: 'p2', from: 'p1', at: 2 },
      { tabId: 'p3', from: 'p1', at: 3 },
      { tabId: 'p4', from: 'p2', at: 4 }
    ])
    expect(branchLinks(room, ['p2', 'p4']).map((entry) => entry.tabId)).toEqual(['p2', 'p4'])
  })

  it('releases the whole branch and leaves the rest', () => {
    const next = releaseBranch({ w: room }, 'w', ['p2', 'p4'])
    expect(Object.keys(next.w?.links ?? {}).sort()).toEqual(['o', 'p1', 'p3', 't'])
    expect(releaseBranch({ w: room }, 'w', ['zz']).w).toBe(room)
  })
})
