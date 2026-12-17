// Forca fork: site rules for focus (fleet/plans/focus-tools.md, step 2). Pure rules shared by the
// renderer (which decides what is blocked now) and main (which stops those pages from loading).
import { focusEndsAt, focusPhaseAt, isStoredRecord, type FocusSession } from './focus-session'

/** focus: blocked during a session that blocks sites; always: blocked all day; budget: minutes a day. */
export type FocusSiteMode = 'focus' | 'always' | 'budget'

export type FocusSiteRule = {
  id: string
  /** A host with an optional path: "youtube.com" or "youtube.com/shorts". */
  site: string
  mode: FocusSiteMode
  /** Minutes a day, for a budget. */
  minutes: number
}

export type FocusBlock = {
  rule: FocusSiteRule
  /** When it opens again on its own; null for an always rule. */
  until: number | null
}

export const FOCUS_OPEN_ANYWAY_MINUTES = 5
export const FOCUS_OPEN_ANYWAY_PAUSE_MS = 15_000
export const FOCUS_DEFAULT_BUDGET_MINUTES = 20

function parseUrl(input: string): URL | null {
  try {
    const url = new URL(input)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function hostOf(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, '')
}

/** A typed site or a pasted link as "host/path", or null when it names no site. */
export function normalizeFocusSite(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) {
    return null
  }
  const url = parseUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
  if (!url || (!url.hostname.includes('.') && url.hostname !== 'localhost')) {
    return null
  }
  const path = url.pathname.replace(/\/+$/, '')
  return `${hostOf(url)}${path}`
}

/** The site of a page, host only: what "Block during focus" adds. */
export function focusSiteOfUrl(url: string): string | null {
  const parsed = parseUrl(url)
  return parsed ? hostOf(parsed) : null
}

/** A rule's site covers the page: same host or a subdomain, and the path at or under its path. */
export function focusSiteMatches(site: string, url: string): boolean {
  const parsed = parseUrl(url)
  if (!parsed) {
    return false
  }
  const slash = site.indexOf('/')
  const host = slash === -1 ? site : site.slice(0, slash)
  const path = slash === -1 ? '' : site.slice(slash)
  const pageHost = hostOf(parsed)
  if (pageHost !== host && !pageHost.endsWith(`.${host}`)) {
    return false
  }
  const pagePath = parsed.pathname.replace(/\/+$/, '')
  return !path || pagePath === path || pagePath.startsWith(`${path}/`)
}

/** The local calendar day, "2026-12-17": budgets start again each day. */
export function focusDayKey(ms: number): string {
  const date = new Date(ms)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function nextLocalMidnight(ms: number): number {
  const date = new Date(ms)
  date.setHours(24, 0, 0, 0)
  return date.getTime()
}

export type FocusSiteState = {
  rules: readonly FocusSiteRule[]
  session: FocusSession | null
  /** Seconds used today, by rule id. */
  usedToday: Readonly<Record<string, number>>
  /** Rule id -> until when "Open for 5 min" lets it through. */
  allows: Readonly<Record<string, number>>
  now: number
}

/** Every rule blocking right now, and until when. */
export function activeFocusBlocks(state: FocusSiteState): FocusBlock[] {
  const { rules, session, usedToday, allows, now } = state
  const focusing = session !== null && session.blockSites && focusPhaseAt(session, now) === 'focus'
  const blocks: FocusBlock[] = []
  for (const rule of rules) {
    if ((allows[rule.id] ?? 0) > now) {
      continue
    }
    if (rule.mode === 'focus' && focusing && session) {
      blocks.push({ rule, until: focusEndsAt(session) })
    } else if (rule.mode === 'always') {
      blocks.push({ rule, until: null })
    } else if (rule.mode === 'budget' && (usedToday[rule.id] ?? 0) >= rule.minutes * 60) {
      blocks.push({ rule, until: nextLocalMidnight(now) })
    }
  }
  return blocks
}

export function focusBlockForUrl(blocks: readonly FocusBlock[], url: string): FocusBlock | null {
  return blocks.find((block) => focusSiteMatches(block.rule.site, url)) ?? null
}

/** A locked session takes "Open for 5 min" away until its focus time ends. */
export function focusLockedAt(session: FocusSession | null, now: number): boolean {
  return session !== null && session.locked && focusPhaseAt(session, now) === 'focus'
}

export function parseFocusSiteRule(value: unknown): FocusSiteRule | null {
  if (!isStoredRecord(value)) {
    return null
  }
  const { id, site, mode, minutes } = value
  if (
    typeof id !== 'string' ||
    typeof site !== 'string' ||
    (mode !== 'focus' && mode !== 'always' && mode !== 'budget')
  ) {
    return null
  }
  const normalized = normalizeFocusSite(site)
  if (!normalized) {
    return null
  }
  const wanted = typeof minutes === 'number' && Number.isFinite(minutes) ? minutes : 0
  return {
    id,
    site: normalized,
    mode,
    minutes: Math.min(24 * 60, Math.max(1, Math.round(wanted || FOCUS_DEFAULT_BUDGET_MINUTES)))
  }
}
