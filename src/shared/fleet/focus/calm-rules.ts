// Forca fork: calm pages (fleet/plans/focus-tools.md, step 3). Per site: which pages are the feed
// (covered by one search box), what to hide on its other pages, and where a search goes. Kept as
// data so a site that changes its page is a one-line fix. Written 2026-12-17 from each site's known
// markup; not yet checked on the live sites (the e2e test uses local copies).

export const CALM_SITE_IDS = [
  'youtube',
  'x',
  'reddit',
  'linkedin',
  'facebook',
  'instagram'
] as const
export type CalmSiteId = (typeof CALM_SITE_IDS)[number]

export type CalmSite = {
  id: CalmSiteId
  name: string
  /** The site and its subdomains. */
  hosts: readonly string[]
  /** Feed pages: "/" is that page only; "/shorts/*" is that page and everything under it. */
  feeds: readonly string[]
  /** Hidden on every page of the site while calm is on. */
  hide: readonly string[]
  /** A search: this address with the words added at the end. */
  search: string
}

export const CALM_SITES: readonly CalmSite[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    hosts: ['youtube.com'],
    feeds: ['/', '/feed/trending', '/feed/explore', '/shorts/*'],
    // Shorts, suggestions and end screens: the video panel's Focus switch hides them (one switch).
    hide: [],
    search: 'https://www.youtube.com/results?search_query='
  },
  {
    id: 'x',
    name: 'X',
    hosts: ['x.com', 'twitter.com'],
    feeds: ['/home', '/explore/*'],
    hide: [
      '[data-testid="sidebarColumn"] section:has([aria-label^="Timeline: Trending"])',
      '[data-testid="sidebarColumn"] aside[aria-label="Who to follow"]'
    ],
    search: 'https://x.com/search?q='
  },
  {
    id: 'reddit',
    name: 'Reddit',
    hosts: ['reddit.com'],
    feeds: ['/', '/best', '/hot', '/new', '/r/popular/*', '/r/all/*'],
    hide: ['#right-sidebar-container', '[slot="right-sidebar"]'],
    search: 'https://www.reddit.com/search/?q='
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    hosts: ['linkedin.com'],
    feeds: ['/feed/*'],
    hide: ['aside.scaffold-layout__aside'],
    search: 'https://www.linkedin.com/search/results/all/?keywords='
  },
  {
    id: 'facebook',
    name: 'Facebook',
    hosts: ['facebook.com'],
    feeds: ['/', '/home.php', '/watch/*', '/reel/*', '/reels/*'],
    hide: ['[role="complementary"]'],
    search: 'https://www.facebook.com/search/top/?q='
  },
  {
    id: 'instagram',
    name: 'Instagram',
    hosts: ['instagram.com'],
    feeds: ['/', '/explore', '/reels/*'],
    hide: ['a[href="/reels/"]', 'a[href="/explore/"]'],
    search: 'https://www.instagram.com/explore/search/keyword/?q='
  }
]

function parsePage(url: string): URL | null {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed : null
  } catch {
    return null
  }
}

export function calmSiteOfUrl(url: string): CalmSite | null {
  const page = parsePage(url)
  if (!page) {
    return null
  }
  const host = page.hostname.toLowerCase()
  return (
    CALM_SITES.find((site) =>
      site.hosts.some((name) => host === name || host.endsWith(`.${name}`))
    ) ?? null
  )
}

/** The page is one of the site's feeds. */
export function isCalmFeedUrl(site: CalmSite, url: string): boolean {
  const page = parsePage(url)
  if (!page) {
    return false
  }
  const path = page.pathname.replace(/\/+$/, '') || '/'
  return site.feeds.some((feed) => {
    if (!feed.endsWith('/*')) {
      return path === feed
    }
    const base = feed.slice(0, -2)
    return path === base || path.startsWith(`${base}/`)
  })
}

export function calmHideCss(site: CalmSite): string {
  return site.hide.length === 0 ? '' : `${site.hide.join(',\n')} { display: none !important; }`
}

export function calmSearchUrl(site: CalmSite, words: string): string {
  return `${site.search}${encodeURIComponent(words.trim())}`
}

export function isCalmSiteId(value: unknown): value is CalmSiteId {
  return CALM_SITE_IDS.some((id) => id === value)
}
