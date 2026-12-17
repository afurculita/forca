import { describe, expect, it } from 'vitest'
import { openQuietTabIds, quietLinkCounts, quietOutside } from './QuietLinkDot'

describe('quiet link counts (link routing step 6)', () => {
  const quiet = [
    { worktreeId: 'w1', tabId: 't1', spaceId: 'a', at: 1 },
    { worktreeId: 'w1', tabId: 't2', spaceId: 'a', at: 2 },
    { worktreeId: 'w2', tabId: 't3', spaceId: 'b', at: 3 },
    { worktreeId: 'w3', tabId: 't4', spaceId: null, at: 4 },
    { worktreeId: 'w2', tabId: 'closed', spaceId: 'b', at: 5 }
  ]

  it('counts open tabs per space, skipping closed tabs and links with no space', () => {
    const open = openQuietTabIds(quiet, {
      w1: [{ id: 't1' }, { id: 't2' }],
      w2: [{ id: 't3' }],
      w3: [{ id: 't4' }]
    })
    expect(open).toEqual(['t1', 't2', 't3', 't4'])
    const counts = quietLinkCounts(quiet, new Set(open))
    expect([...counts]).toEqual([
      ['a', 2],
      ['b', 1]
    ])
  })

  it('adds up only the spaces the dock does not show, for the All button', () => {
    const counts = new Map([
      ['a', 2],
      ['b', 1],
      ['c', 4]
    ])
    expect(quietOutside(counts, ['a'])).toBe(5)
    expect(quietOutside(counts, ['a', 'b', 'c'])).toBe(0)
  })
})
