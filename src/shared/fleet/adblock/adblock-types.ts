// Forca fork: ad and tracker blocking with Brave's engine (fleet/plans/adblock.md).
// Shared by main (engine, lists, settings), the page preload and the renderer (shield, Settings).

export const FLEET_ADBLOCK_CHANNELS = {
  /** Renderer → main: the settings and the lists' state. */
  state: 'fleet:adblock:state',
  /** Renderer → main: change some settings. */
  update: 'fleet:adblock:update',
  /** Renderer → main: turn blocking on or off for one site. */
  site: 'fleet:adblock:site',
  /** Renderer → main: download the lists again now. */
  updateLists: 'fleet:adblock:updateLists',
  /** Main → renderer: the settings or lists changed. */
  changed: 'fleet:adblock:changed',
  /** Renderer → main: blocked counts for these guest webContents ids. */
  counts: 'fleet:adblock:counts',
  /** Main → renderer: a page's blocked count changed. */
  countChanged: 'fleet:adblock:countChanged',
  /** Page preload → main (sync): this frame's hiding rules and page scripts. */
  cosmetics: 'fleet:adblock:cosmetics',
  /** Page preload → main (sync): generic hiding rules for these classes and ids. */
  classIdSelectors: 'fleet:adblock:classIdSelectors',
  /** Renderer → main: a link with its tracking parameters removed, for copying. */
  cleanLink: 'fleet:adblock:cleanLink'
} as const

/** Brave's two levels. Standard spares a site's own requests; Aggressive blocks them too. */
export type AdblockLevel = 'off' | 'standard' | 'aggressive'

export type AdblockSettings = {
  level: AdblockLevel
  /** Hide cookie notices (Brave's "Cookie notice blocker" lists). */
  cookieNotices: boolean
  /** Remove tracking parameters (utm_source, fbclid…) from pages opened and links copied. */
  cleanLinks: boolean
  /** Optional lists from Brave's catalog the user turned on, by catalog uuid. */
  extraLists: string[]
  /** Default lists the user turned off, by catalog uuid. */
  offLists: string[]
  /** List addresses the user added. */
  customListUrls: string[]
  /** The user's own rules, one per line, as filter lists write them. */
  myFilters: string
  /** Sites (host names) where blocking is off. A site covers its subdomains. */
  offSites: string[]
}

export const DEFAULT_ADBLOCK_SETTINGS: AdblockSettings = {
  level: 'standard',
  cookieNotices: true,
  cleanLinks: true,
  extraLists: [],
  offLists: [],
  customListUrls: [],
  myFilters: '',
  offSites: []
}

/** One entry of Brave's list catalog (brave/adblock-resources, filter_lists/list_catalog.json). */
export type AdblockCatalogEntry = {
  uuid: string
  title: string
  desc?: string
  langs?: string[]
  hidden?: boolean | null
  default_enabled?: boolean | null
  /** Brave's Standard level applies this list only to other sites' requests. */
  first_party_protections?: boolean | null
  /** 1: the list may use trusted page scripts. */
  permission_mask?: number | null
  sources: { url: string; format?: string }[]
}

/** How a list shows in Settings. */
export type AdblockListGroup = 'core' | 'cookies' | 'annoyances' | 'regional' | 'other'

export type AdblockListView = {
  uuid: string
  title: string
  desc: string
  group: AdblockListGroup
  on: boolean
  /** Brave turns it on by itself; it is still switchable. */
  byDefault: boolean
}

export type AdblockState = {
  settings: AdblockSettings
  lists: AdblockListView[]
  /** When the lists were last downloaded and built, ms since epoch; null before the first time. */
  updatedAt: number | null
  updating: boolean
  /** Rules in the running engine; 0 before it is built. */
  ruleCount: number
  /** The last download or build problem, in plain words. */
  error: string | null
  /** False when this build has no engine for this computer. */
  available: boolean
}

/** What the page preload asks main for at document start. */
export type AdblockCosmetics = {
  css: string
  script: string
  /** True when generic class and id hiding applies on this page. */
  generic: boolean
  exceptions: string[]
  /** uBlock's procedural rules (`:has-text()` and the rest), one JSON text each, as the engine gives them. */
  procedural: string[]
}

const COOKIE_LIST_UUIDS = new Set([
  'AC023D22-AE88-4060-A978-4FEEEC4221693',
  '86D0622A-FD1C-44F9-B896-7AC87148A080',
  '9683A6F7-009D-46D9-AD66-E9CBCBDF06FB'
])

/** AdGuard's URL tracking list in Brave's catalog; the Remove tracking from links switch runs it. */
const TRACKING_LIST_UUID = 'E2FA7D98-0BD5-493E-8AF4-950604ADE9CB'

/** Lists that only make sense in Brave's iOS or mobile apps. */
const SKIPPED_LIST_UUIDS = new Set(['9F38E77A-64AA-4C5F-AF37-727CAE1266FF'])

const ANNOYANCE_WORDS =
  /annoy|distraction|newsletter|social|youtube|ai suggestions|chat app|app promo/i

export function adblockListGroup(entry: AdblockCatalogEntry): AdblockListGroup {
  if (COOKIE_LIST_UUIDS.has(entry.uuid)) {
    return 'cookies'
  }
  if (entry.langs && entry.langs.length > 0) {
    return 'regional'
  }
  if (entry.hidden && entry.default_enabled) {
    return 'core'
  }
  return ANNOYANCE_WORDS.test(entry.title) ? 'annoyances' : 'other'
}

/** Brave's catalog has lists for mobile apps and for Brave's own switches; these are not shown. */
export function isAdblockListShown(entry: AdblockCatalogEntry): boolean {
  if (SKIPPED_LIST_UUIDS.has(entry.uuid) || /mobile-only/i.test(entry.title)) {
    return false
  }
  // Hidden lists Brave does not turn on are its own toggles (embeds, Adblock Only Mode).
  return !(entry.hidden && !entry.default_enabled)
}

function matchesLanguage(entry: AdblockCatalogEntry, languages: string[]): boolean {
  const wanted = new Set(languages.map((lang) => lang.toLowerCase().split(/[-_]/)[0]))
  // English pages are covered by EasyList, which is in Brave's default list.
  wanted.delete('en')
  return (entry.langs ?? []).some((lang) => wanted.has(lang.toLowerCase()))
}

/** Whether a catalog list is on, as Brave decides it plus the user's switches. */
export function isAdblockListOn(
  entry: AdblockCatalogEntry,
  settings: AdblockSettings,
  languages: string[]
): boolean {
  if (!isAdblockListShown(entry)) {
    return false
  }
  if (settings.offLists.includes(entry.uuid)) {
    return false
  }
  if (settings.extraLists.includes(entry.uuid)) {
    return true
  }
  if (COOKIE_LIST_UUIDS.has(entry.uuid)) {
    return settings.cookieNotices
  }
  if (entry.uuid === TRACKING_LIST_UUID) {
    return settings.cleanLinks
  }
  if (entry.langs && entry.langs.length > 0) {
    return matchesLanguage(entry, languages)
  }
  return entry.default_enabled === true
}

export function adblockListViews(
  catalog: AdblockCatalogEntry[],
  settings: AdblockSettings,
  languages: string[]
): AdblockListView[] {
  // The tracking list has its own switch (Remove tracking from links), as the cookie lists do.
  const listed = (entry: AdblockCatalogEntry): boolean =>
    isAdblockListShown(entry) && entry.uuid !== TRACKING_LIST_UUID
  return catalog.filter(listed).map((entry) => ({
    uuid: entry.uuid,
    title: entry.title,
    desc: entry.desc ?? '',
    group: adblockListGroup(entry),
    on: isAdblockListOn(entry, settings, languages),
    byDefault:
      COOKIE_LIST_UUIDS.has(entry.uuid) ||
      entry.default_enabled === true ||
      (Boolean(entry.langs?.length) && matchesLanguage(entry, languages))
  }))
}

export type AdblockSource = { url: string; trusted: boolean }

/**
 * The list addresses for the two engines. `others` holds lists Brave spares a site's own requests
 * with at the Standard level; `all` holds lists that apply to every request.
 */
export function chooseAdblockSources(
  catalog: AdblockCatalogEntry[],
  settings: AdblockSettings,
  languages: string[]
): { others: AdblockSource[]; all: AdblockSource[] } {
  const others: AdblockSource[] = []
  const all: AdblockSource[] = []
  const seen = new Set<string>()
  for (const entry of catalog) {
    if (!isAdblockListOn(entry, settings, languages)) {
      continue
    }
    const target = entry.first_party_protections ? others : all
    for (const source of entry.sources) {
      if (!seen.has(source.url)) {
        seen.add(source.url)
        target.push({ url: source.url, trusted: entry.permission_mask === 1 })
      }
    }
  }
  for (const url of settings.customListUrls) {
    if (!seen.has(url)) {
      seen.add(url)
      all.push({ url, trusted: false })
    }
  }
  return { others, all }
}

/** Electron's resource type → the request type Brave's engine expects. */
const REQUEST_TYPES: Record<string, string> = {
  mainFrame: 'document',
  subFrame: 'subdocument',
  stylesheet: 'stylesheet',
  script: 'script',
  image: 'image',
  font: 'font',
  object: 'object',
  xhr: 'xmlhttprequest',
  ping: 'ping',
  cspReport: 'csp_report',
  media: 'media',
  webSocket: 'websocket'
}

export function adblockRequestType(resourceType: string): string {
  return REQUEST_TYPES[resourceType] ?? 'other'
}

export function adblockHostOf(url: string): string | null {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'http:' || protocol === 'https:' ? hostname.toLowerCase() : null
  } catch {
    return null
  }
}

/** The off-site entry that covers this host, if any. A site covers its subdomains. */
export function adblockOffSiteFor(host: string, offSites: string[]): string | null {
  const bare = host.replace(/^www\./, '')
  for (const site of offSites) {
    const entry = site.replace(/^www\./, '')
    if (bare === entry || bare.endsWith(`.${entry}`)) {
      return site
    }
  }
  return null
}

/** The rules a user list or My filters may hold: one per line, at most this many characters. */
export const ADBLOCK_MY_FILTERS_MAX = 512 * 1024
export const ADBLOCK_CUSTOM_LISTS_MAX = 30

function stringList(value: unknown, max: number): string[] {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string' && item.length > 0)
        .slice(0, max)
    : []
}

/** Reads saved or sent settings; anything missing or wrong falls back to the default. */
export function parseAdblockSettings(value: unknown): AdblockSettings {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const level = raw.level === 'off' || raw.level === 'aggressive' ? raw.level : 'standard'
  return {
    level,
    cookieNotices:
      typeof raw.cookieNotices === 'boolean'
        ? raw.cookieNotices
        : DEFAULT_ADBLOCK_SETTINGS.cookieNotices,
    cleanLinks:
      typeof raw.cleanLinks === 'boolean' ? raw.cleanLinks : DEFAULT_ADBLOCK_SETTINGS.cleanLinks,
    extraLists: stringList(raw.extraLists, 200),
    offLists: stringList(raw.offLists, 200),
    customListUrls: stringList(raw.customListUrls, ADBLOCK_CUSTOM_LISTS_MAX).filter((url) =>
      /^https?:\/\//i.test(url)
    ),
    myFilters:
      typeof raw.myFilters === 'string' ? raw.myFilters.slice(0, ADBLOCK_MY_FILTERS_MAX) : '',
    offSites: [...new Set(stringList(raw.offSites, 5000).map((site) => site.toLowerCase()))]
  }
}

/** The session preload that hides ads and runs page scripts (built by sandboxed-script-bundles). */
export const ADBLOCK_PRELOAD_FILE = 'fleet-adblock-preload.js'

export type FleetAdblockApi = {
  state: () => Promise<AdblockState>
  update: (change: Partial<AdblockSettings>) => Promise<AdblockState>
  /** Turns blocking on or off for the site of this page address. */
  setSite: (pageUrl: string, on: boolean) => Promise<AdblockState>
  updateLists: () => Promise<AdblockState>
  /** Blocked counts by guest webContents id. */
  counts: (webContentsIds: number[]) => Promise<Record<number, number>>
  onChanged: (listener: () => void) => () => void
  onCount: (listener: (counts: Record<number, number>) => void) => () => void
  /** The link without its tracking parameters; the same link when there is nothing to remove. */
  cleanLink: (url: string) => Promise<string>
}
