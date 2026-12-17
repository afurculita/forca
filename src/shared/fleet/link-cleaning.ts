/**
 * Forca fork (fleet/plans/link-routing.md, step 4, "Clean links"): before a link is routed, take
 * it out of "safe link" and click-tracking wrappers and drop tracking parameters, so routing
 * (and the page) sees the real address. Pure, so it is easy to test.
 */

function parse(href: string): URL | null {
  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

/** Wrappers that carry the real address in a query parameter. */
const REDIRECTS: { matches: (url: URL) => boolean; params: string[] }[] = [
  // Slack's link redirects: slack-redir.net in the app, slack-redirect.com in some emails.
  {
    matches: (url) =>
      hostIs(url.hostname, 'slack-redir.net') || hostIs(url.hostname, 'slack-redirect.com'),
    params: ['url']
  },
  // Google search results and Gmail: google.com/url?q=… (or url=…).
  {
    matches: (url) => /(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname === '/url',
    params: ['q', 'url']
  },
  // Outlook and Microsoft Defender "Safe Links".
  {
    matches: (url) => hostIs(url.hostname, 'safelinks.protection.outlook.com'),
    params: ['url']
  },
  // Teams uses the same Safe Links service under another address.
  {
    matches: (url) =>
      url.hostname === 'statics.teams.cdn.office.net' && url.pathname.includes('safelinks'),
    params: ['url']
  },
  { matches: (url) => /^l[m]?\.facebook\.com$/.test(url.hostname), params: ['u'] },
  { matches: (url) => url.hostname === 'l.instagram.com', params: ['u'] },
  {
    matches: (url) => hostIs(url.hostname, 'linkedin.com') && url.pathname.startsWith('/redir/'),
    params: ['url']
  },
  {
    matches: (url) => url.hostname === 'www.youtube.com' && url.pathname === '/redirect',
    params: ['q']
  }
]

// Wrappers inside wrappers (a Safe Link around a Google redirect) are unwrapped this many times.
const MAX_UNWRAPS = 3

/** The address inside a known redirect wrapper, else the link itself. */
export function unwrapRedirect(href: string): string {
  let current = href
  for (let step = 0; step < MAX_UNWRAPS; step++) {
    const url = parse(current)
    const wrapper = url ? REDIRECTS.find((entry) => entry.matches(url)) : undefined
    if (!url || !wrapper) {
      break
    }
    const inner = wrapper.params.map((name) => url.searchParams.get(name)).find(Boolean)
    if (!inner || !parse(inner)) {
      break
    }
    current = inner
  }
  return current
}

/** Tracking parameters dropped from every site. `utm_*` is matched by its start. */
const TRACKING = new Set([
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'gbraid',
  'wbraid',
  'msclkid',
  'twclid',
  'ttclid',
  'li_fat_id',
  'igshid',
  'yclid',
  'mc_cid',
  'mc_eid',
  '_hsenc',
  '_hsmi',
  '__hssc',
  '__hstc',
  '__hsfp',
  'hsctatracking',
  'mkt_tok',
  'oly_anon_id',
  'oly_enc_id',
  'vero_id',
  'vero_conv',
  'rb_clickid',
  's_cid',
  '_ga',
  '_gl',
  'ref_src',
  'ref_url'
])

/** Parameters that track only on some sites; elsewhere they may mean something. */
const SITE_TRACKING: { domain: string; params: string[] }[] = [
  { domain: 'youtube.com', params: ['si', 'feature', 'pp'] },
  { domain: 'youtu.be', params: ['si', 'feature'] },
  { domain: 'open.spotify.com', params: ['si'] },
  { domain: 'x.com', params: ['s', 't'] },
  { domain: 'twitter.com', params: ['s', 't'] },
  { domain: 'instagram.com', params: ['igsh', 'img_index'] },
  { domain: 'linkedin.com', params: ['trk', 'trackingId', 'lipi', 'midToken', 'midSig'] },
  { domain: 'amazon.com', params: ['ref_', 'pd_rd_r', 'pd_rd_w', 'pd_rd_wg', 'pf_rd_p', 'pf_rd_r'] }
]

function isTracking(name: string, host: string): boolean {
  const lower = name.toLowerCase()
  if (lower.startsWith('utm_') || TRACKING.has(lower)) {
    return true
  }
  return SITE_TRACKING.some((site) => hostIs(host, site.domain) && site.params.includes(name))
}

/** The link without tracking parameters. Unchanged (same string) when it had none. */
export function stripTracking(href: string): string {
  const url = parse(href)
  if (!url || !url.search) {
    return href
  }
  const host = url.hostname.toLowerCase()
  const names = [...new Set(url.searchParams.keys())].filter((name) => isTracking(name, host))
  if (names.length === 0) {
    return href
  }
  for (const name of names) {
    url.searchParams.delete(name)
  }
  return url.href
}

/** Unwraps redirects, then drops tracking. Same string back when nothing changed. */
export function cleanLink(href: string): string {
  return stripTracking(unwrapRedirect(href))
}

/** Link shorteners: their links are followed (without opening them) to see the real address. */
const SHORTENERS = new Set([
  'bit.ly',
  'bitly.com',
  't.co',
  'tinyurl.com',
  'ow.ly',
  'buff.ly',
  'lnkd.in',
  'goo.gl',
  'rebrand.ly',
  'cutt.ly',
  'is.gd',
  'shorturl.at',
  't.ly',
  'tiny.cc',
  'rb.gy',
  'dub.sh',
  'aka.ms',
  'shorturl.com',
  'trib.al',
  'hubs.ly',
  'hubs.la',
  'spoti.fi',
  'amzn.to'
])

export function isShortLink(href: string): boolean {
  const url = parse(href)
  return url !== null && SHORTENERS.has(url.hostname.toLowerCase().replace(/^www\./, ''))
}
