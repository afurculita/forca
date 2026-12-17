// Forca fork: per-site memory for reading mode (fleet/plans/reading-mode.md, rule 5 and step 3).
// Pure rules only: the site key of an address, reading and capping the stored list, and which ways
// of leaving the view keep a site. Nothing here leaves the machine.
import { READING_SHAPES, type ReadingShape } from '../../../../shared/fleet/reading/reading-plan'
import { parseSiteLook, type SiteLook } from './site-themes/site-look'

export const READING_SITES_KEY = 'forca.reading.sites.v1'
export const MAX_READING_SITES = 500

/**
 * `auto`: the view opens by itself on this site. `shape`: the "Show as" pick for it. `theme`: the
 * person turned the site theme on or off (absent: on where a recipe exists, fleet/plans/site-themes.md).
 * `look`: the theme's look for this site, once changed.
 */
export type ReadingSite = {
  auto: boolean
  shape?: ReadingShape
  theme?: boolean
  look?: SiteLook
  at: number
}

/** How a site is shown: the page as served, restyled by a theme, or in the reading view. */
export type SiteMode = 'original' | 'theme' | 'reader'
export type ReadingSites = Record<string, ReadingSite>

/** How a reading view was left. */
export type ReadingLeave = 'purpose' | 'link' | 'navigate' | 'tab-closed'

/** The site of a web address: its host, lowercased, without a leading `www.`. Null for others. */
export function readingSiteKey(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  return host || null
}

/** Leaving while still in the view keeps the site; Esc, ⌥R or the book forgets it. */
export function leaveKeepsSite(leave: ReadingLeave): boolean {
  return leave !== 'purpose'
}

function parseSite(value: unknown): ReadingSite | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const record: Record<string, unknown> = { ...value }
  if (typeof record.auto !== 'boolean' || typeof record.at !== 'number') {
    return null
  }
  if (!Number.isFinite(record.at)) {
    return null
  }
  const site: ReadingSite = { auto: record.auto, at: record.at }
  const shape = READING_SHAPES.find((option) => option === record.shape)
  if (shape) {
    site.shape = shape
  }
  if (typeof record.theme === 'boolean') {
    site.theme = record.theme
  }
  const look = parseSiteLook(record.look)
  if (look) {
    site.look = look
  }
  return site
}

/** Keeps the most recent sites, at most `MAX_READING_SITES`. */
function capSites(sites: ReadingSites): ReadingSites {
  const entries = Object.entries(sites)
  if (entries.length <= MAX_READING_SITES) {
    return sites
  }
  entries.sort((a, b) => b[1].at - a[1].at)
  return Object.fromEntries(entries.slice(0, MAX_READING_SITES))
}

/** The stored sites. Broken data reads as no sites; a broken entry is dropped. */
export function parseReadingSites(raw: string | null): ReadingSites {
  let value: unknown = null
  try {
    value = raw ? JSON.parse(raw) : null
  } catch {
    return {}
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {}
  }
  const sites: ReadingSites = {}
  for (const [host, entry] of Object.entries(value)) {
    const site = parseSite(entry)
    if (site && host) {
      sites[host] = site
    }
  }
  return capSites(sites)
}

/** An entry that says nothing (not remembered, no shape, no theme choice) is dropped. */
function put(sites: ReadingSites, host: string, site: ReadingSite): ReadingSites {
  const next = { ...sites }
  if (site.auto || site.shape || site.theme !== undefined || site.look) {
    next[host] = site
  } else {
    delete next[host]
  }
  return capSites(next)
}

/** The view opens by itself on this site from now on. Its shape pick stays. */
export function rememberSite(sites: ReadingSites, host: string, now: number): ReadingSites {
  return put(sites, host, { ...sites[host], auto: true, at: now })
}

/**
 * The view stops opening by itself on this site. Its "Show as" pick stays: only "Auto" clears
 * that, so leaving the view on purpose never loses a layout the person chose.
 */
export function stopAutoOpen(sites: ReadingSites, host: string): ReadingSites {
  const site = sites[host]
  return site?.auto ? put(sites, host, { ...site, auto: false }) : sites
}

/** The site is forgotten, with its shape pick. */
export function forgetSite(sites: ReadingSites, host: string): ReadingSites {
  if (!(host in sites)) {
    return sites
  }
  const next = { ...sites }
  delete next[host]
  return next
}

/** Stores the "Show as" pick for a site; null clears it (back to the agent's choice). */
export function setSiteShape(
  sites: ReadingSites,
  host: string,
  shape: ReadingShape | null,
  now: number
): ReadingSites {
  const site: ReadingSite = { ...(sites[host] ?? { auto: false }), at: now }
  delete site.shape
  return put(sites, host, shape ? { ...site, shape } : site)
}

/**
 * The person picks how the site shows. Theme: the theme is on and the view stops opening by itself.
 * Reading view: the view opens by itself and the theme is off. Original: neither.
 */
export function setSiteMode(
  sites: ReadingSites,
  host: string,
  mode: SiteMode,
  now: number
): ReadingSites {
  const site = sites[host] ?? { auto: false, at: now }
  return put(sites, host, { ...site, auto: mode === 'reader', theme: mode === 'theme', at: now })
}

/** The theme's look for the site, kept as a whole so later default changes do not move it. */
export function setSiteLook(
  sites: ReadingSites,
  host: string,
  look: SiteLook | null,
  now: number
): ReadingSites {
  const site: ReadingSite = { ...(sites[host] ?? { auto: false }), at: now }
  delete site.look
  return put(sites, host, look ? { ...site, look } : site)
}
