// Forca fork: the essential sites and the hosts each one loads from first (fleet/plans/essential-sites.md,
// step 2, LOCAL-396). Hosts measured with fleet/research/site-speed/origins.mjs on 2026-12-18: the
// asset hosts a signed-out first load used in its first 3 s. Ad and tracking hosts are left out;
// the ad blocker drops them anyway.

export type EssentialSite = {
  key: string
  /** Hosts the site answers on; a subdomain matches too. */
  hosts: readonly string[]
  /** Other origins worth opening with the page's own. */
  origins: readonly string[]
  /**
   * Fetch a same-site link after a short hover, not only on mouse press. Only for sites whose
   * links load whole pages; sites that handle clicks in their own code would waste the fetch.
   */
  hoverPrefetch?: boolean
}

// More specific hosts first: mail.google.com is Gmail, not Google Search.
export const ESSENTIAL_SITES: readonly EssentialSite[] = [
  {
    key: 'gmail',
    hosts: ['mail.google.com'],
    origins: ['https://www.gstatic.com', 'https://accounts.google.com', 'https://fonts.gstatic.com']
  },
  {
    key: 'google',
    hosts: ['google.com'],
    origins: ['https://www.gstatic.com', 'https://fonts.gstatic.com']
  },
  {
    key: 'youtube',
    hosts: ['youtube.com', 'youtu.be'],
    origins: [
      'https://www.youtube.com',
      'https://i.ytimg.com',
      'https://fonts.gstatic.com',
      'https://www.gstatic.com',
      'https://fonts.googleapis.com'
    ]
  },
  {
    key: 'wikipedia',
    hosts: ['wikipedia.org'],
    origins: ['https://upload.wikimedia.org', 'https://thumb.wikimedia.org'],
    hoverPrefetch: true
  },
  { key: 'facebook', hosts: ['facebook.com'], origins: ['https://static.xx.fbcdn.net'] },
  { key: 'instagram', hosts: ['instagram.com'], origins: ['https://static.cdninstagram.com'] },
  {
    key: 'x',
    hosts: ['x.com', 'twitter.com'],
    origins: ['https://abs.twimg.com', 'https://api.x.com', 'https://pbs.twimg.com']
  },
  {
    key: 'reddit',
    hosts: ['reddit.com'],
    origins: [
      'https://www.redditstatic.com',
      'https://styles.redditmedia.com',
      'https://preview.redd.it',
      'https://external-preview.redd.it'
    ]
  },
  {
    key: 'github',
    hosts: ['github.com'],
    origins: ['https://github.githubassets.com', 'https://avatars.githubusercontent.com']
  }
]

/** The essential site an address belongs to, or null. */
export function essentialSiteFor(url: string): EssentialSite | null {
  const host = parseWebUrl(url)?.hostname
  if (!host) {
    return null
  }
  return (
    ESSENTIAL_SITES.find((site) =>
      site.hosts.some((h) => host === h || host.endsWith(`.${h}`))
    ) ?? null
  )
}

/** A connection opened without use is dropped by Chromium after about 10 s; open again after that. */
export const PRECONNECT_REPEAT_MS = 10_000
const MAX_REMEMBERED = 200

/**
 * The origins to open now for `url`: its own, then its essential site's hosts. Skips origins opened
 * in the last PRECONNECT_REPEAT_MS and records the ones it returns in `lastAt`.
 * Nothing for addresses on this machine or the local network, or for IP addresses.
 */
export function planPreconnect(url: string, lastAt: Map<string, number>, now: number): string[] {
  const parsed = parseWebUrl(url)
  if (!parsed || isLocalHost(parsed.hostname)) {
    return []
  }
  if (lastAt.size > MAX_REMEMBERED) {
    for (const [origin, at] of lastAt) {
      if (now - at >= PRECONNECT_REPEAT_MS) {
        lastAt.delete(origin)
      }
    }
  }
  const wanted = [parsed.origin, ...(essentialSiteFor(url)?.origins ?? [])]
  const due = [...new Set(wanted)].filter((origin) => {
    const at = lastAt.get(origin)
    return at === undefined || now - at >= PRECONNECT_REPEAT_MS
  })
  for (const origin of due) {
    lastAt.set(origin, now)
  }
  return due
}

/** True when two addresses share an origin (a link to the page's own site needs no new connection). */
export function sameOrigin(a: string, b: string): boolean {
  const left = parseWebUrl(a)
  const right = parseWebUrl(b)
  return left !== null && right !== null && left.origin === right.origin
}

function parseWebUrl(url: string): URL | null {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed : null
  } catch {
    return null
  }
}

function isLocalHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.ts.net') ||
    host.startsWith('[') ||
    /^\d+(\.\d+){3}$/.test(host) ||
    !host.includes('.')
  )
}
