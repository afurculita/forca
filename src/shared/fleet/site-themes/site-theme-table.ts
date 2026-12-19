// Forca fork: site theme CSS by site, kept in main so a page's preload can put it in at document
// start, before the page first draws (fleet/plans/site-themes.md, LOCAL-340). The window works the
// table out from the person's choices and sends it whenever they change.

export const FLEET_SITE_THEME_CHANNELS = {
  /** Window to main: the whole table, again after every change. */
  table: 'fleet:siteTheme:table',
  /** Page preload to main: the CSS for this page's address. */
  css: 'fleet:siteTheme:css',
  /** Main to every page: the table changed, ask again. */
  changed: 'fleet:siteTheme:changed'
} as const

export const SITE_RECIPE_IDS = [
  'hackernews',
  'reddit',
  'github',
  'lobsters',
  'stackexchange',
  'discourse',
  'google',
  'facebook',
  'instagram',
  'x',
  'gmail',
  'general'
] as const

export type SiteRecipeId = (typeof SITE_RECIPE_IDS)[number]

/** Stack Exchange sites that do not live under stackexchange.com. */
const STACK_EXCHANGE_HOSTS = new Set([
  'stackoverflow.com',
  'superuser.com',
  'serverfault.com',
  'askubuntu.com',
  'mathoverflow.net',
  'stackapps.com'
])

/**
 * Hosts many Discourse forums use. A match only offers the recipe: its CSS applies only to pages
 * that say they are Discourse, so a non-Discourse forum on such a host is left as it is.
 */
const DISCOURSE_HOST = /^(discourse|discuss|forum|forums|community|talk|meta|internals|users)\./

export type SiteThemeTable = {
  /** Sites the person chose for, by site key; '' means the theme is off there. */
  sites: Record<string, string>
  /** The CSS a site with a recipe made for it gets when the person chose nothing. */
  recipes: Partial<Record<SiteRecipeId, string>>
}

export const EMPTY_SITE_THEME_TABLE: SiteThemeTable = { sites: {}, recipes: {} }

export type FleetSiteThemesApi = {
  setTable: (table: SiteThemeTable) => void
}

/** The site an address belongs to: its host without "www.", or null for a non-web address. */
export function siteKeyOf(url: string): string | null {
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

/** The recipe made for a site, or null when only the general one fits. */
export function siteRecipeIdFor(host: string): Exclude<SiteRecipeId, 'general'> | null {
  if (host === 'news.ycombinator.com') {
    return 'hackernews'
  }
  if (host === 'reddit.com' || host.endsWith('.reddit.com')) {
    return 'reddit'
  }
  if (host === 'github.com') {
    return 'github'
  }
  if (host === 'lobste.rs') {
    return 'lobsters'
  }
  if (
    STACK_EXCHANGE_HOSTS.has(host) ||
    host.endsWith('.stackexchange.com') ||
    host.endsWith('.stackoverflow.com')
  ) {
    return 'stackexchange'
  }
  if (DISCOURSE_HOST.test(host)) {
    return 'discourse'
  }
  // Google Search on any country domain (google.com, google.ro, google.co.uk); the page script acts
  // only on /search (fleet/plans/essential-sites.md, step 3).
  if (GOOGLE_HOST.test(host)) {
    return 'google'
  }
  // Facebook, Instagram and X keep their own look; the recipes carry their tools
  // (fleet/plans/essential-sites.md, step 4).
  if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'web.facebook.com') {
    return 'facebook'
  }
  if (host === 'instagram.com') {
    return 'instagram'
  }
  if (host === 'mail.google.com') {
    return 'gmail'
  }
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.x.com') {
    return 'x'
  }
  return null
}

const GOOGLE_HOST = /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/

/** The theme CSS for a page at `url`; '' for none. */
export function siteThemeCssFor(table: SiteThemeTable, url: string): string {
  const key = siteKeyOf(url)
  if (!key) {
    return ''
  }
  if (Object.hasOwn(table.sites, key)) {
    return table.sites[key] ?? ''
  }
  const recipe = siteRecipeIdFor(key)
  return recipe ? (table.recipes[recipe] ?? '') : ''
}

function stringRecord(value: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return out
  }
  for (const [key, css] of Object.entries(value)) {
    if (typeof css === 'string') {
      out[key] = css
    }
  }
  return out
}

/** A table sent over IPC; anything that is not one reads as empty. */
export function parseSiteThemeTable(value: unknown): SiteThemeTable {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return EMPTY_SITE_THEME_TABLE
  }
  const record: Record<string, unknown> = { ...value }
  const recipes = stringRecord(record.recipes)
  const kept: SiteThemeTable['recipes'] = {}
  for (const id of SITE_RECIPE_IDS) {
    if (id !== 'general' && recipes[id]) {
      kept[id] = recipes[id]
    }
  }
  return { sites: stringRecord(record.sites), recipes: kept }
}
