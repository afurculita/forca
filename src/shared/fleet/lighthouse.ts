// Forca fork (LOCAL-280): Lighthouse on a local page, run in a separate headless Chrome that main
// starts (never the user's tab), with the last runs kept per address so a new run shows what
// changed. Pure parts live here so they can be tested without Electron.

export const FLEET_LIGHTHOUSE_CHANNELS = {
  run: 'fleet:lighthouse:run',
  cancel: 'fleet:lighthouse:cancel',
  history: 'fleet:lighthouse:history'
} as const

export const LIGHTHOUSE_CATEGORIES = [
  'performance',
  'accessibility',
  'best-practices',
  'seo'
] as const
export type LighthouseCategory = (typeof LIGHTHOUSE_CATEGORIES)[number]

export type LighthousePreset = 'mobile' | 'desktop'

export function isLighthousePreset(value: unknown): value is LighthousePreset {
  return value === 'mobile' || value === 'desktop'
}

/** The metrics shown with a before/after change. Lower is better for all three. */
export const LIGHTHOUSE_METRICS = ['lcpMs', 'cls', 'tbtMs'] as const
export type LighthouseMetric = (typeof LIGHTHOUSE_METRICS)[number]

/** What one run measured. Scores are 0–100; null when Lighthouse could not score it. */
export type LighthouseSummary = {
  scores: Record<LighthouseCategory, number | null>
  metrics: Record<LighthouseMetric, number | null>
  /** Lighthouse's own warnings, e.g. a redirect or a slow page. */
  warnings: string[]
}

export type LighthouseRun = LighthouseSummary & {
  id: string
  url: string
  preset: LighthousePreset
  /** When it finished, ms since epoch. */
  at: number
  /** The HTML report in the temp folder; null once removed. */
  reportPath: string | null
}

export type LighthouseOutcome =
  | { ok: true; run: LighthouseRun; previous: LighthouseRun | null }
  | {
      ok: false
      reason: 'no-chrome' | 'busy' | 'not-local' | 'cancelled' | 'failed'
      message?: string
    }

export type FleetLighthouseApi = {
  /** Runs Lighthouse on `url` in headless Chrome. Resolves when it ends, fails or is stopped. */
  run: (url: string, preset: LighthousePreset) => Promise<LighthouseOutcome>
  /** Stops the run in progress, if any, and closes its Chrome. */
  cancel: () => Promise<void>
  /** Earlier runs for `url` with `preset`, newest first. */
  history: (url: string, preset: LighthousePreset) => Promise<LighthouseRun[]>
}

// ---- Worker messages (main <-> the Lighthouse utility process) ----

export type LighthouseJob = {
  url: string
  preset: LighthousePreset
  /** Chrome's executable; null lets chrome-launcher look for it. */
  chromePath: string | null
  userDataDir: string
  reportPath: string
}

export type LighthouseWorkerMessage =
  | { type: 'chrome'; pid: number }
  | { type: 'done'; summary: LighthouseSummary }
  | { type: 'no-chrome' }
  | { type: 'failed'; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function parseLighthouseJob(value: unknown): LighthouseJob | null {
  if (!isRecord(value)) {
    return null
  }
  const { url, preset, chromePath, userDataDir, reportPath } = value
  if (
    typeof url !== 'string' ||
    !isLighthousePreset(preset) ||
    (chromePath !== null && typeof chromePath !== 'string') ||
    typeof userDataDir !== 'string' ||
    typeof reportPath !== 'string'
  ) {
    return null
  }
  return { url, preset, chromePath, userDataDir, reportPath }
}

function parseScores(value: unknown): Record<LighthouseCategory, number | null> {
  const record = isRecord(value) ? value : {}
  return {
    performance: finiteOrNull(record.performance),
    accessibility: finiteOrNull(record.accessibility),
    'best-practices': finiteOrNull(record['best-practices']),
    seo: finiteOrNull(record.seo)
  }
}

function parseMetrics(value: unknown): Record<LighthouseMetric, number | null> {
  const record = isRecord(value) ? value : {}
  return {
    lcpMs: finiteOrNull(record.lcpMs),
    cls: finiteOrNull(record.cls),
    tbtMs: finiteOrNull(record.tbtMs)
  }
}

function parseSummary(value: Record<string, unknown>): LighthouseSummary {
  return {
    scores: parseScores(value.scores),
    metrics: parseMetrics(value.metrics),
    warnings: Array.isArray(value.warnings)
      ? value.warnings.filter((entry): entry is string => typeof entry === 'string')
      : []
  }
}

export function parseWorkerMessage(value: unknown): LighthouseWorkerMessage | null {
  if (!isRecord(value)) {
    return null
  }
  if (value.type === 'chrome' && typeof value.pid === 'number') {
    return { type: 'chrome', pid: value.pid }
  }
  if (value.type === 'done' && isRecord(value.summary)) {
    return { type: 'done', summary: parseSummary(value.summary) }
  }
  if (value.type === 'no-chrome') {
    return { type: 'no-chrome' }
  }
  if (value.type === 'failed') {
    return { type: 'failed', message: typeof value.message === 'string' ? value.message : '' }
  }
  return null
}

/** Reads scores and metrics from a Lighthouse result (`lhr`). */
export function summaryFromLhr(lhr: unknown): LighthouseSummary {
  const record = isRecord(lhr) ? lhr : {}
  const categories = isRecord(record.categories) ? record.categories : {}
  const audits = isRecord(record.audits) ? record.audits : {}
  const score = (id: LighthouseCategory): number | null => {
    const category = categories[id]
    const value = isRecord(category) ? finiteOrNull(category.score) : null
    return value === null ? null : Math.round(value * 100)
  }
  const numeric = (id: string): number | null => {
    const audit = audits[id]
    return isRecord(audit) ? finiteOrNull(audit.numericValue) : null
  }
  return {
    scores: {
      performance: score('performance'),
      accessibility: score('accessibility'),
      'best-practices': score('best-practices'),
      seo: score('seo')
    },
    metrics: {
      lcpMs: numeric('largest-contentful-paint'),
      cls: numeric('cumulative-layout-shift'),
      tbtMs: numeric('total-blocking-time')
    },
    warnings: Array.isArray(record.runWarnings)
      ? record.runWarnings.filter((entry): entry is string => typeof entry === 'string')
      : []
  }
}

// ---- History: the last runs per address and preset ----

export const MAX_RUNS_PER_PAGE = 5
export const MAX_PAGES = 50

export type LighthouseHistory = Record<string, LighthouseRun[]>

/** One history list per address (without its #fragment) and preset. */
export function historyKey(url: string, preset: LighthousePreset): string {
  return `${preset} ${url.split('#')[0]}`
}

function parseRun(value: unknown): LighthouseRun | null {
  if (!isRecord(value)) {
    return null
  }
  const { id, url, preset, at, reportPath } = value
  if (
    typeof id !== 'string' ||
    typeof url !== 'string' ||
    !isLighthousePreset(preset) ||
    typeof at !== 'number'
  ) {
    return null
  }
  return {
    ...parseSummary(value),
    id,
    url,
    preset,
    at,
    reportPath: typeof reportPath === 'string' ? reportPath : null
  }
}

export function parseHistory(value: unknown): LighthouseHistory {
  const history: LighthouseHistory = {}
  const pages = isRecord(value) && isRecord(value.pages) ? value.pages : {}
  for (const [key, runs] of Object.entries(pages)) {
    if (Array.isArray(runs)) {
      const parsed = runs.map(parseRun).filter((run) => run !== null)
      if (parsed.length > 0) {
        history[key] = parsed.slice(0, MAX_RUNS_PER_PAGE)
      }
    }
  }
  return history
}

/**
 * Adds `run` first in its page's list. Keeps MAX_RUNS_PER_PAGE runs per page and MAX_PAGES pages
 * (the pages run longest ago go first). Returns the runs that fell out, so their reports go too.
 */
export function addRun(
  history: LighthouseHistory,
  run: LighthouseRun
): { history: LighthouseHistory; dropped: LighthouseRun[] } {
  const key = historyKey(run.url, run.preset)
  const runs = [run, ...(history[key] ?? [])]
  const dropped = runs.slice(MAX_RUNS_PER_PAGE)
  const next: LighthouseHistory = { ...history, [key]: runs.slice(0, MAX_RUNS_PER_PAGE) }
  const keys = Object.keys(next).sort((a, b) => (next[b]?.[0]?.at ?? 0) - (next[a]?.[0]?.at ?? 0))
  for (const old of keys.slice(MAX_PAGES)) {
    dropped.push(...(next[old] ?? []))
    delete next[old]
  }
  return { history: next, dropped }
}

// ---- Before/after ----

export type LighthouseTrend = 'better' | 'worse' | 'same'
export type LighthouseChange = { change: number; trend: LighthouseTrend }

export type LighthouseDelta = {
  scores: Record<LighthouseCategory, LighthouseChange | null>
  metrics: Record<LighthouseMetric, LighthouseChange | null>
}

/** Rounding that matches what is shown: whole points and ms, CLS to 3 decimals. */
function rounded(metric: LighthouseMetric | 'score', value: number): number {
  return metric === 'cls' ? Math.round(value * 1000) / 1000 : Math.round(value)
}

function change(
  kind: LighthouseMetric | 'score',
  before: number | null,
  after: number | null
): LighthouseChange | null {
  if (before === null || after === null) {
    return null
  }
  const diff = rounded(kind, rounded(kind, after) - rounded(kind, before))
  // Higher is better for scores; lower is better for every metric shown.
  const good = kind === 'score' ? diff > 0 : diff < 0
  return { change: diff, trend: diff === 0 ? 'same' : good ? 'better' : 'worse' }
}

/** What changed from `before` to `after`; null parts where either run has no value. */
export function runDelta(before: LighthouseSummary, after: LighthouseSummary): LighthouseDelta {
  return {
    scores: {
      performance: change('score', before.scores.performance, after.scores.performance),
      accessibility: change('score', before.scores.accessibility, after.scores.accessibility),
      'best-practices': change(
        'score',
        before.scores['best-practices'],
        after.scores['best-practices']
      ),
      seo: change('score', before.scores.seo, after.scores.seo)
    },
    metrics: {
      lcpMs: change('lcpMs', before.metrics.lcpMs, after.metrics.lcpMs),
      cls: change('cls', before.metrics.cls, after.metrics.cls),
      tbtMs: change('tbtMs', before.metrics.tbtMs, after.metrics.tbtMs)
    }
  }
}
