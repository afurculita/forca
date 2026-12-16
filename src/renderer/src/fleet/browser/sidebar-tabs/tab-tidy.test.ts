import { describe, expect, it } from 'vitest'
import {
  groupTabRows,
  parseTabTidy,
  planTidy,
  siteOf,
  sortTabRows,
  type TidyCandidate
} from './tab-tidy'

const HOUR = 3_600_000
const now = 1000 * HOUR

const row = (title: string, url: string | null, openedAt: number, lastSeen = openedAt) => ({
  title,
  url,
  kind: url ? 'browser' : 'terminal',
  openedAt,
  lastSeen
})

describe('sorting and grouping', () => {
  const rows = [
    row('Beta', 'https://www.github.com/a', 2, 9),
    row('alpha', 'https://docs.dev/x', 3, 1),
    row('Shell', null, 1, 5)
  ]
  const titles = (list: readonly { title: string }[]) => list.map((entry) => entry.title)

  it('sorts by when opened, newest, last looked at, title and site', () => {
    expect(titles(sortTabRows(rows, 'opened'))).toEqual(['Shell', 'Beta', 'alpha'])
    expect(titles(sortTabRows(rows, 'newest'))).toEqual(['alpha', 'Beta', 'Shell'])
    expect(titles(sortTabRows(rows, 'lastSeen'))).toEqual(['Beta', 'Shell', 'alpha'])
    expect(titles(sortTabRows(rows, 'title'))).toEqual(['alpha', 'Beta', 'Shell'])
    expect(titles(sortTabRows(rows, 'site'))).toEqual(['alpha', 'Beta', 'Shell'])
  })

  it('groups by kind or by site, and not at all when off', () => {
    expect(groupTabRows(rows, 'kind').map((group) => group.label)).toEqual(['Pages', 'Terminals'])
    expect(groupTabRows(rows, 'site').map((group) => group.label)).toEqual([
      'github.com',
      'docs.dev',
      'Terminals'
    ])
    expect(groupTabRows(rows, 'none')).toEqual([{ label: null, rows }])
    expect(siteOf('not a url')).toBe(null)
  })

  it('puts pages read from this Mac in their own group', () => {
    const web = row('Docs', 'https://docs.dev/a', 1)
    const local = row('Design review', 'file:///Users/me/review.html', 2)
    const shell = { ...row('zsh', null, 3), kind: 'terminal' }
    const rows = [web, local, shell]
    expect(groupTabRows(rows, 'none')).toEqual([
      { label: null, rows: [web, shell] },
      { label: 'Local pages', rows: [local] }
    ])
    expect(groupTabRows(rows, 'kind').map((group) => group.label)).toEqual([
      'Pages',
      'Local pages',
      'Terminals'
    ])
    expect(groupTabRows(rows, 'site').map((group) => group.label)).toEqual([
      'docs.dev',
      'Local pages',
      'Terminals'
    ])
  })

  it('reads saved choices and falls back on anything unknown', () => {
    expect(parseTabTidy({ sort: 'title', group: 'site', autoCloseAfter: '3d' })).toEqual({
      sort: 'title',
      group: 'site',
      autoCloseAfter: '3d'
    })
    expect(parseTabTidy({ sort: 'size', autoCloseAfter: 5 })).toEqual({
      sort: 'opened',
      group: 'none',
      autoCloseAfter: 'never'
    })
  })
})

const tab = (tabId: string, extra: Partial<TidyCandidate> = {}): TidyCandidate => ({
  worktreeId: 'w',
  tabId,
  contentType: 'browser',
  address: `https://site/${tabId}`,
  lastSeen: now,
  shown: false,
  kept: false,
  owner: null,
  ...extra
})

describe('planTidy', () => {
  const ids = (list: readonly TidyCandidate[]) => list.map((entry) => entry.tabId)

  it('closes all but the last-looked-at copy of a page, never a kept one', () => {
    const plan = planTidy(
      [
        tab('old', { address: 'https://a', lastSeen: now - 9 * HOUR }),
        tab('recent', { address: 'https://a', lastSeen: now - HOUR }),
        tab('kept', { address: 'https://b', kept: true, lastSeen: now - 9 * HOUR }),
        tab('copy', { address: 'https://b' })
      ],
      now,
      new Set()
    )
    expect(ids(plan.duplicates)).toEqual(['old', 'copy'])
  })

  it('never closes terminals, kept tabs or the tab on screen', () => {
    const plan = planTidy(
      [
        tab('term', { contentType: 'terminal', lastSeen: 0 }),
        tab('kept', { kept: true, lastSeen: 0 }),
        tab('shown', { shown: true, lastSeen: 0 }),
        tab('page', { lastSeen: 0 })
      ],
      now,
      new Set()
    )
    expect(ids(plan.leftOpen)).toEqual(['page'])
    expect(ids(plan.allButKept)).toEqual(['page'])
  })

  it("leaves a busy chat's tabs out of Tidy up, and lists a finished chat's", () => {
    const plan = planTidy(
      [
        tab('busy', { owner: 'session:busy', lastSeen: 0 }),
        tab('done', { owner: 'session:done', lastSeen: now }),
        tab('stale', { lastSeen: 0 })
      ],
      now,
      new Set(['session:busy'])
    )
    expect(ids(plan.fromFinishedChats)).toEqual(['done'])
    expect(ids(plan.tidy)).toEqual(['stale'])
    expect(ids(plan.leftOpen)).toEqual(['busy', 'stale'])
  })
})
