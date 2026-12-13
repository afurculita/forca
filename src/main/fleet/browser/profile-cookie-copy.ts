import { getDomain } from 'tldts'
import type { Cookie, CookiesSetDetails, Session } from 'electron'
import type {
  ForcaCopySignInsResult,
  ForcaProfileSite
} from '../../../shared/fleet/browser-profiles'

/** The registrable domain a cookie belongs to, so one site's cookies copy together. */
export function siteOfCookieDomain(domain: string | undefined): string | null {
  const host = domain?.replace(/^\./, '').trim().toLowerCase()
  if (!host) {
    return null
  }
  return getDomain(host, { allowPrivateDomains: true }) ?? host
}

/**
 * How to write one cookie into another jar so it behaves the same there, or null when it
 * should not be copied (expired, or no domain to write it for).
 */
export function cookieSetDetails(cookie: Cookie, nowSeconds: number): CookiesSetDetails | null {
  const domain = cookie.domain?.trim()
  if (!domain) {
    return null
  }
  const persistent = !cookie.session && typeof cookie.expirationDate === 'number'
  if (persistent && (cookie.expirationDate ?? 0) <= nowSeconds) {
    return null
  }
  const host = domain.replace(/^\./, '')
  // __Host- cookies must be secure, host-only and on "/"; __Secure- cookies must be secure.
  const hostPrefixed = cookie.name.startsWith('__Host-')
  const secure = Boolean(cookie.secure) || hostPrefixed || cookie.name.startsWith('__Secure-')
  const path = hostPrefixed ? '/' : cookie.path?.startsWith('/') ? cookie.path : '/'
  // Chromium reads the scheme from the URL: a secure cookie set over http is rejected.
  const bracketed = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host
  const details: CookiesSetDetails = {
    url: `${secure ? 'https' : 'http'}://${bracketed}${path}`,
    name: cookie.name,
    value: cookie.value,
    path,
    secure,
    httpOnly: Boolean(cookie.httpOnly),
    sameSite: cookie.sameSite ?? 'unspecified'
  }
  // A host-only cookie must stay host-only: passing a domain would widen it to subdomains.
  if (!hostPrefixed && !cookie.hostOnly) {
    details.domain = domain
  }
  if (persistent) {
    details.expirationDate = cookie.expirationDate
  }
  return details
}

/** Sites with cookies in a jar, most cookies first. */
export function groupCookieSites(cookies: readonly Cookie[]): ForcaProfileSite[] {
  const counts = new Map<string, number>()
  for (const cookie of cookies) {
    const site = siteOfCookieDomain(cookie.domain)
    if (site) {
      counts.set(site, (counts.get(site) ?? 0) + 1)
    }
  }
  return [...counts]
    .map(([site, count]) => ({ site, cookies: count }))
    .sort((a, b) => b.cookies - a.cookies || a.site.localeCompare(b.site))
}

/** Copies the chosen sites' cookies, as they are now, from one session's jar to another's. */
export async function copySessionCookies(
  from: Session,
  to: Session,
  sites: ReadonlySet<string> | null,
  nowSeconds: number
): Promise<ForcaCopySignInsResult> {
  const cookies = await from.cookies.get({})
  const copiedSites = new Set<string>()
  let copied = 0
  let skipped = 0
  for (const cookie of cookies) {
    const site = siteOfCookieDomain(cookie.domain)
    if (!site || (sites && !sites.has(site))) {
      continue
    }
    const details = cookieSetDetails(cookie, nowSeconds)
    if (!details) {
      skipped += 1
      continue
    }
    try {
      await to.cookies.set(details)
      copied += 1
      copiedSites.add(site)
    } catch {
      // Chromium refuses some cookies (for example SameSite=None without Secure); skip them.
      skipped += 1
    }
  }
  await to.cookies.flushStore()
  return { ok: true, copied, skipped, sites: copiedSites.size }
}
