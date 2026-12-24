// Forca fork: tabs that play streaming sites in Apple's WebKit view, which has FairPlay
// (fleet/plans/essential-sites.md, "Streaming sites in WebKit", step 9).
import { essentialSiteFor } from '../site-speed/essential-sites'

/** Saved in settings. `moved`: sites that asked for DRM Chromium lacks. `chromium`: sites the
 *  person sent back. `noticed`: sites whose first move was already announced. */
export type WebkitSiteRules = {
  moved?: string[]
  chromium?: string[]
  noticed?: string[]
}

/** Open in WebKit from the first load (Crest's list, plus Spotify and Apple Music). */
export const FIXED_WEBKIT_SITES: readonly string[] = [
  'netflix.com',
  'disneyplus.com',
  'max.com',
  'hbomax.com',
  'primevideo.com',
  'open.spotify.com',
  'music.apple.com'
]

/** Free video sites probe for Widevine without needing it; they never move by themselves. */
const NEVER_MOVED: readonly string[] = [
  'twitch.tv',
  'vimeo.com',
  'dailymotion.com',
  'tiktok.com',
  'linkedin.com'
]

function hostOf(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null
    }
    return parsed.hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return null
  }
}

function onSite(host: string, site: string): boolean {
  return host === site || host.endsWith(`.${site}`)
}

function matchSite(host: string, sites: readonly string[] | undefined): string | null {
  return sites?.find((site) => onSite(host, site)) ?? null
}

/** The site a rule names for `url`: its host without `www.`. */
export function webkitSiteOf(url: string): string | null {
  return hostOf(url)
}

/** Whether `url` opens in WebKit: a person's rule wins, then the fixed list and moved sites. */
export function opensInWebkit(url: string, rules: WebkitSiteRules | undefined): boolean {
  const host = hostOf(url)
  if (!host || matchSite(host, rules?.chromium)) {
    return false
  }
  return Boolean(matchSite(host, FIXED_WEBKIT_SITES) ?? matchSite(host, rules?.moved))
}

/** Whether a DRM refusal on `url` may move its site to WebKit. */
export function mayMoveToWebkit(url: string, rules: WebkitSiteRules | undefined): boolean {
  const host = hostOf(url)
  return Boolean(
    host &&
    !matchSite(host, rules?.chromium) &&
    !matchSite(host, NEVER_MOVED) &&
    !essentialSiteFor(url)
  )
}

/** The rule name for a site: the fixed-list entry it falls under, else its host. */
export function webkitRuleSite(url: string): string | null {
  const host = hostOf(url)
  return host ? (matchSite(host, FIXED_WEBKIT_SITES) ?? host) : null
}

export function isFixedWebkitSite(site: string): boolean {
  return FIXED_WEBKIT_SITES.includes(site)
}

/** What the WebKit view reports: its state after each change, with load events marked. */
export type WebkitViewState = {
  url: string
  title: string
  progress: number
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  secure: boolean
  themeColor: string | null
  camera: boolean
  microphone: boolean
  event?: 'start' | 'commit' | 'finish' | 'fail' | 'crash' | 'open'
  error?: string
  /** The address a page opened in a new window (`event: 'open'`). */
  target?: string
}

/** The tab's area in the window, in CSS pixels from the top left. */
export type WebkitBounds = { x: number; y: number; width: number; height: number }

export type WebkitGo = 'back' | 'forward' | 'reload' | 'stop'

export const FLEET_WEBKIT_CHANNELS = {
  available: 'fleet:webkit:available',
  show: 'fleet:webkit:show',
  load: 'fleet:webkit:load',
  go: 'fleet:webkit:go',
  focus: 'fleet:webkit:focus',
  close: 'fleet:webkit:close',
  state: 'fleet:webkit:state',
  /** From a Chromium page: it asked for Widevine or PlayReady and was refused. */
  drmRefused: 'fleet:webkit:drm-refused',
  /** To the window: that page's tab id and address. */
  drm: 'fleet:webkit:drm'
} as const

export type FleetWebkitApi = {
  /** True on a Mac where the WebKit add-on loaded. */
  available: () => Promise<boolean>
  /** Shows the tab's WebKit view over `bounds`, making it and loading `url` the first time. With
   *  `bounds` null the view hides; `snapshot` then returns its last picture as a data URL. */
  show: (args: {
    pageId: string
    url: string
    bounds: WebkitBounds | null
    snapshot?: boolean
  }) => Promise<string | null>
  load: (pageId: string, url: string) => void
  go: (pageId: string, action: WebkitGo) => void
  focus: (pageId: string) => void
  close: (pageId: string) => Promise<void>
  onState: (listener: (pageId: string, state: WebkitViewState) => void) => () => void
  onDrmRefused: (listener: (pageId: string, url: string) => void) => () => void
}
