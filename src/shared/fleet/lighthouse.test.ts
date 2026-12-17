import { describe, expect, it } from 'vitest'
import {
  MAX_PAGES,
  MAX_RUNS_PER_PAGE,
  addRun,
  historyKey,
  parseHistory,
  parseWorkerMessage,
  runDelta,
  summaryFromLhr,
  type LighthouseHistory,
  type LighthouseRun,
  type LighthouseSummary
} from './lighthouse'

function summary(
  performance: number,
  lcpMs: number,
  cls: number,
  tbtMs: number
): LighthouseSummary {
  return {
    scores: { performance, accessibility: 90, 'best-practices': 100, seo: null },
    metrics: { lcpMs, cls, tbtMs },
    warnings: []
  }
}

function run(id: string, url: string, at: number): LighthouseRun {
  return {
    ...summary(80, 2000, 0.1, 100),
    id,
    url,
    preset: 'mobile',
    at,
    reportPath: `/tmp/${id}.html`
  }
}

describe('Lighthouse before/after (LOCAL-280)', () => {
  it('marks higher scores and lower metrics as better', () => {
    const delta = runDelta(summary(70, 2500, 0.2, 300), summary(85, 1800, 0.05, 300))
    expect(delta.scores.performance).toEqual({ change: 15, trend: 'better' })
    expect(delta.scores.accessibility).toEqual({ change: 0, trend: 'same' })
    expect(delta.scores.seo).toBeNull()
    expect(delta.metrics.lcpMs).toEqual({ change: -700, trend: 'better' })
    expect(delta.metrics.cls).toEqual({ change: -0.15, trend: 'better' })
    expect(delta.metrics.tbtMs).toEqual({ change: 0, trend: 'same' })
  })

  it('marks lower scores and higher metrics as worse, ignoring noise below what is shown', () => {
    const delta = runDelta(summary(90, 1000, 0.1001, 100.2), summary(60, 1200.4, 0.1004, 100.4))
    expect(delta.scores.performance).toEqual({ change: -30, trend: 'worse' })
    expect(delta.metrics.lcpMs).toEqual({ change: 200, trend: 'worse' })
    expect(delta.metrics.cls?.trend).toBe('same')
    expect(delta.metrics.tbtMs?.trend).toBe('same')
  })

  it('reads scores (0-100) and metrics from a Lighthouse result', () => {
    const parsed = summaryFromLhr({
      categories: { performance: { score: 0.934 }, seo: { score: null } },
      audits: {
        'largest-contentful-paint': { numericValue: 1234.5 },
        'cumulative-layout-shift': { numericValue: 0.02 }
      },
      runWarnings: ['slow', 3]
    })
    expect(parsed.scores).toEqual({
      performance: 93,
      accessibility: null,
      'best-practices': null,
      seo: null
    })
    expect(parsed.metrics).toEqual({ lcpMs: 1234.5, cls: 0.02, tbtMs: null })
    expect(parsed.warnings).toEqual(['slow'])
  })
})

describe('Lighthouse history (LOCAL-280)', () => {
  it('keys by address without the fragment, per preset', () => {
    expect(historyKey('http://localhost:3000/a?b=1#top', 'mobile')).toBe(
      'mobile http://localhost:3000/a?b=1'
    )
    expect(historyKey('http://localhost:3000/a', 'desktop')).not.toBe(
      historyKey('http://localhost:3000/a', 'mobile')
    )
  })

  it('keeps the newest runs per page and drops the rest', () => {
    let history: LighthouseHistory = {}
    const dropped: LighthouseRun[] = []
    for (let i = 0; i < MAX_RUNS_PER_PAGE + 2; i++) {
      const next = addRun(history, run(`r${i}`, 'http://localhost:3000/', i))
      history = next.history
      dropped.push(...next.dropped)
    }
    const runs = history[historyKey('http://localhost:3000/', 'mobile')] ?? []
    expect(runs.map((entry) => entry.id)).toEqual(['r6', 'r5', 'r4', 'r3', 'r2'])
    expect(dropped.map((entry) => entry.id)).toEqual(['r0', 'r1'])
  })

  it('forgets the page run longest ago once there are too many pages', () => {
    let history: LighthouseHistory = {}
    for (let i = 0; i < MAX_PAGES; i++) {
      history = addRun(history, run(`p${i}`, `http://localhost:3000/${i}`, i + 1)).history
    }
    const next = addRun(history, run('new', 'http://localhost:3000/new', 1000))
    expect(Object.keys(next.history)).toHaveLength(MAX_PAGES)
    expect(next.history[historyKey('http://localhost:3000/0', 'mobile')]).toBeUndefined()
    expect(next.dropped.map((entry) => entry.id)).toEqual(['p0'])
  })

  it('reads a saved file back and skips broken entries', () => {
    const saved = JSON.parse(
      JSON.stringify({ pages: addRun({}, run('a', 'http://localhost:1/', 5)).history })
    )
    expect(parseHistory(saved)).toEqual(addRun({}, run('a', 'http://localhost:1/', 5)).history)
    expect(parseHistory({ pages: { x: [{ id: 1 }], y: 'no' } })).toEqual({})
    expect(parseHistory(null)).toEqual({})
  })

  it('reads worker messages and refuses unknown ones', () => {
    expect(parseWorkerMessage({ type: 'chrome', pid: 42 })).toEqual({ type: 'chrome', pid: 42 })
    expect(parseWorkerMessage({ type: 'no-chrome' })).toEqual({ type: 'no-chrome' })
    expect(parseWorkerMessage({ type: 'chrome' })).toBeNull()
    expect(parseWorkerMessage('done')).toBeNull()
  })
})
