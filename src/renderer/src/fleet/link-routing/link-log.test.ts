import { beforeEach, describe, expect, it, vi } from 'vitest'

type Tab = { id: string; url: string }
const tabs: { byWorktree: Record<string, Tab[]> } = { byWorktree: {} }

vi.mock('@/store/index', () => ({
  useAppStore: { getState: () => ({ browserTabsByWorktree: tabs.byWorktree }) }
}))

const { SETTLE_MS, landingOfTab, pageNow, useLinkLog, usedSinceLanding } =
  await import('./link-log')

function land(url: string, tabId = 't1') {
  return useLinkLog.getState().record({
    url,
    worktreeId: 'w1',
    tabId,
    created: true,
    quiet: false,
    before: 'w0',
    reason: { clue: 'pr', number: 3 },
    sender: { app: 'com.tinyspeck.slackmacgap', name: 'Slack', title: '#payments' },
    profile: null
  })
}

describe('link log', () => {
  beforeEach(() => {
    useLinkLog.setState({ landings: [] })
    tabs.byWorktree = {}
  })

  it('finds the newest landing of a tab, and where the page is now', () => {
    tabs.byWorktree = { w2: [{ id: 't1', url: 'https://a.test/x' }] }
    land('https://a.test/old')
    const newest = land('https://a.test/x')
    expect(landingOfTab('t1')?.id).toBe(newest.id)
    expect(pageNow('t1')).toEqual({ worktreeId: 'w2', url: 'https://a.test/x' })
    expect(pageNow('gone')).toBeNull()
  })

  it('counts a page as used only when it went elsewhere after it settled', () => {
    tabs.byWorktree = { w1: [{ id: 't1', url: 'https://a.test/redirected' }] }
    const landing = land('https://a.test/x')
    // In its first seconds a page only redirects by itself.
    expect(usedSinceLanding(landing, landing.at + 1000)).toBe(false)
    const settled = { ...landing, settledUrl: 'https://a.test/redirected' }
    const later = landing.at + SETTLE_MS + 1
    expect(usedSinceLanding(settled, later)).toBe(false)
    tabs.byWorktree.w1 = [{ id: 't1', url: 'https://a.test/redirected#part' }]
    expect(usedSinceLanding(settled, later)).toBe(false)
    tabs.byWorktree.w1 = [{ id: 't1', url: 'https://a.test/other' }]
    expect(usedSinceLanding(settled, later)).toBe(true)
    // A closed page cannot be taken back.
    tabs.byWorktree = {}
    expect(usedSinceLanding(settled, landing.at + 1)).toBe(true)
  })

  it('keeps the newest 100 landings', () => {
    for (let index = 0; index < 105; index++) {
      land(`https://a.test/${index}`, `t${index}`)
    }
    const { landings } = useLinkLog.getState()
    expect(landings).toHaveLength(100)
    expect(landings[0]?.url).toBe('https://a.test/104')
  })
})
