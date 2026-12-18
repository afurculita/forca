// Forca fork: finds the results on a Google Search page (fleet/plans/essential-sites.md, step 3,
// LOCAL-397). Goes to the page as source text next to googleInGuest: self-contained, no imports
// or outside names.
//
// Google's class names change often, so results are found by what stays: the main column
// (#search), and links that hold a heading (`a:has(h3)`) and point off Google.
import type { GoogleResult } from './google-guest-types'

export function findGoogleResults(root: HTMLElement, base: string): GoogleResult[] {
  const isGoogle = (host: string): boolean => /(^|\.)google\.[a-z.]+$/.test(host)
  const isWeb = (url: URL): boolean => /^https?:$/.test(url.protocol)
  const parse = (text: string | null, from?: string): URL | null => {
    try {
      return text ? new URL(text, from) : null
    } catch {
      return null
    }
  }
  const siteOf = (host: string): string => host.toLowerCase().replace(/^www\./, '')
  // Where a result goes. Google wraps links in /url?q= or /goto?url=. Since 2026 the /goto
  // value is often a sealed token that only Google's redirect can read; then the result opens
  // through that redirect, and its site comes from what the result shows (siteHint).
  const targetOf = (link: HTMLAnchorElement): { url: URL; site: string } | null => {
    const url = parse(link.getAttribute('href'), base)
    if (!url || !isWeb(url)) {
      return null
    }
    if (!isGoogle(url.hostname)) {
      return { url, site: siteOf(url.hostname) }
    }
    if (!/^\/(url|goto)$/.test(url.pathname)) {
      return null
    }
    const inner = parse(url.searchParams.get('q') ?? url.searchParams.get('url'))
    if (inner && isWeb(inner) && !isGoogle(inner.hostname)) {
      return { url: inner, site: siteOf(inner.hostname) }
    }
    return { url, site: '' }
  }
  const hostPattern = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i
  // The site a sealed result belongs to: the address line (cite), Google's "more from this
  // site" link (site:host), or a picture's "… from host" text. Empty when none says.
  const siteHint = (box: HTMLElement): string => {
    for (const cite of box.querySelectorAll('cite')) {
      const head = parse(cite.firstChild?.textContent?.trim() ?? null)
      if (head && isWeb(head)) {
        return siteOf(head.hostname)
      }
    }
    for (const link of box.querySelectorAll<HTMLAnchorElement>(
      'a[href*="site:"], a[href*="site%3A"]'
    )) {
      const query = parse(link.getAttribute('href'), base)?.searchParams.get('q')
      const host = query?.match(/(?:^|\s)site:(\S+)/)?.[1]
      if (host && hostPattern.test(host)) {
        return siteOf(host)
      }
    }
    for (const img of box.querySelectorAll('img[alt]')) {
      const host = img.getAttribute('alt')?.match(/ from (\S+)$/)?.[1]
      if (host && hostPattern.test(host)) {
        return siteOf(host)
      }
    }
    return ''
  }

  const results: GoogleResult[] = []
  const seen = new Set<HTMLElement>()
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a:has(h3)')) {
    const target = targetOf(link)
    if (!target) {
      continue
    }
    // The result's box: the biggest block around the link that holds no other result heading.
    let box: HTMLElement = link
    while (
      box.parentElement &&
      box.parentElement !== root &&
      box.parentElement.querySelectorAll('a h3').length <= 1
    ) {
      box = box.parentElement
    }
    if (!seen.has(box)) {
      seen.add(box)
      results.push({ box, link, url: target.url.href, site: target.site || siteHint(box) })
    }
  }
  return results
}
