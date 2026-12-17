import { beforeEach, describe, expect, it } from 'vitest'
import { useLinkRouting } from './link-routing-store'

describe('quiet landing and the Unsorted list (link routing step 6)', () => {
  beforeEach(() => {
    useLinkRouting.setState({ quiet: [], unsorted: [], landing: 'switch', fallback: 'on-screen' })
  })

  it('counts a quiet link once per tab and forgets a workspace once it is seen', () => {
    const store = useLinkRouting.getState()
    store.noteQuiet({ worktreeId: 'w1', tabId: 't1', spaceId: 's1', at: 1 })
    store.noteQuiet({ worktreeId: 'w1', tabId: 't1', spaceId: 's1', at: 2 })
    store.noteQuiet({ worktreeId: 'w2', tabId: 't2', spaceId: 's1', at: 3 })
    expect(useLinkRouting.getState().quiet.map((link) => link.tabId)).toEqual(['t1', 't2'])
    store.seeQuiet('w1')
    expect(useLinkRouting.getState().quiet.map((link) => link.tabId)).toEqual(['t2'])
    store.dropQuiet('t2')
    expect(useLinkRouting.getState().quiet).toEqual([])
  })

  it('keeps Unsorted links newest first, once per address, and at most 30', () => {
    const store = useLinkRouting.getState()
    store.addUnsorted({ url: 'https://a.test/', sender: null })
    store.addUnsorted({ url: 'https://b.test/', sender: null })
    store.addUnsorted({ url: 'https://a.test/', sender: { app: 'x', name: 'X', title: null } })
    const urls = useLinkRouting.getState().unsorted.map((link) => link.url)
    expect(urls).toEqual(['https://a.test/', 'https://b.test/'])
    expect(useLinkRouting.getState().unsorted[0]?.sender?.name).toBe('X')
    for (let index = 0; index < 40; index += 1) {
      store.addUnsorted({ url: `https://n${index}.test/`, sender: null })
    }
    expect(useLinkRouting.getState().unsorted).toHaveLength(30)
    const first = useLinkRouting.getState().unsorted[0]
    store.removeUnsorted(first?.id ?? '')
    expect(useLinkRouting.getState().unsorted).toHaveLength(29)
    store.clearUnsorted()
    expect(useLinkRouting.getState().unsorted).toEqual([])
  })
})
