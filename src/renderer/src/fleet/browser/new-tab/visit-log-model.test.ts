import { describe, expect, it } from 'vitest'
import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  MAX_VISITS_PER_SCOPE,
  parseVisitLog,
  rankProjectSuggestions,
  recordVisit
} from './visit-log-model'
import { DEFAULT_NEW_TAB_CONFIG, moveSection, parseNewTabConfig, setShown } from './new-tab-config'

const DAY = 24 * 60 * 60 * 1000
const entry = (name: string): BrowserHistoryEntry => ({
  url: `https://${name}.dev/`,
  normalizedUrl: `${name}.dev`,
  title: name,
  lastVisitedAt: 0,
  visitCount: 1
})

describe('project visit log', () => {
  it('counts visits per scope', () => {
    let log = recordVisit({}, 'repo:1', 'a.dev', 10)
    log = recordVisit(log, 'repo:1', 'a.dev', 20)
    log = recordVisit(log, 'repo:2', 'b.dev', 30)
    expect(log).toEqual({
      'repo:1': { 'a.dev': { count: 2, last: 20 } },
      'repo:2': { 'b.dev': { count: 1, last: 30 } }
    })
  })

  it('forgets the least recent URLs past the cap', () => {
    let log = {}
    for (let i = 0; i <= MAX_VISITS_PER_SCOPE; i++) {
      log = recordVisit(log, 's', `u${i}`, i)
    }
    const visits = parseVisitLog(log).s ?? {}
    expect(Object.keys(visits)).toHaveLength(MAX_VISITS_PER_SCOPE)
    expect(visits.u0).toBeUndefined()
  })

  it('puts this project’s sites first, then fills from the global ranking', () => {
    const globalRanking = [entry('a'), entry('b'), entry('c'), entry('d')]
    const now = 100 * DAY
    const visits = {
      'c.dev': { count: 3, last: now },
      'd.dev': { count: 10, last: now - 60 * DAY },
      'gone.dev': { count: 50, last: now }
    }
    const result = rankProjectSuggestions({ visits, globalRanking, limit: 3, now })
    // c is recent; d has more visits but two months ago; gone.dev is not a top site any more.
    expect(result.entries.map((e) => e.title)).toEqual(['c', 'd', 'a'])
    expect(result.rankedForProject).toBe(true)
  })

  it('falls back to the global ranking and honors exclusions', () => {
    const globalRanking = [entry('a'), entry('b'), entry('c')]
    const result = rankProjectSuggestions({
      visits: undefined,
      globalRanking,
      limit: 2,
      now: 0,
      exclude: (e) => e.title === 'a'
    })
    expect(result.entries.map((e) => e.title)).toEqual(['b', 'c'])
    expect(result.rankedForProject).toBe(false)
  })
})

describe('New Tab customize settings', () => {
  it('moves sections and hides parts', () => {
    const moved = moveSection(DEFAULT_NEW_TAB_CONFIG, 'suggested', -1)
    expect(moved.order).toEqual(['workspace', 'pins', 'suggested', 'tabs'])
    expect(moveSection(DEFAULT_NEW_TAB_CONFIG, 'workspace', -1)).toBe(DEFAULT_NEW_TAB_CONFIG)
    const hidden = setShown(DEFAULT_NEW_TAB_CONFIG, 'closed', false)
    expect(hidden.hidden).toEqual(['closed'])
    expect(setShown(hidden, 'closed', true).hidden).toEqual([])
  })

  it('repairs saved settings', () => {
    expect(
      parseNewTabConfig({ order: ['tabs', 'bogus', 'tabs'], hidden: ['pins', 'x'], tiles: 5 })
    ).toEqual({ order: ['tabs', 'workspace', 'pins', 'suggested'], hidden: ['pins'], tiles: 8 })
    expect(parseNewTabConfig('nope')).toEqual(DEFAULT_NEW_TAB_CONFIG)
  })
})
