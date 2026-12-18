// Forca fork: everything Forca knows about Instagram's page (fleet/plans/essential-sites.md,
// step 4, LOCAL-398). Ads are posts with a link to facebook.com/ads/ (AdGuard's filter, 2026-12-18)
// or a "Sponsored" label; suggestions say so in their header (glassgram, 2026-11). The Following
// feed lives at /?variant=following. `readInstagramPage` goes to the page as source text:
// self-contained, no imports or outside names.
import type { SocialPage } from './social-types'

/** Like counts ("liked by"), and follower numbers on a profile. */
export const INSTAGRAM_COUNT_SELECTOR = [
  'a[href*="/liked_by/"]',
  'section:has(svg[aria-label="Like"]) + div:not(:has(form))',
  'a[href*="/followers/"] span'
].join(', ')

/** The Reels and Explore links, hidden with suggestions. */
export const INSTAGRAM_SUGGESTED_LINKS = 'a[href="/reels/"], a[href="/explore/"]'

export function readInstagramPage(doc: Document): SocialPage {
  const win = doc.defaultView
  const path = win?.location.pathname ?? ''
  const folds: SocialPage['folds'] = []
  const ad =
    /^(sponsored|sponsorizat|gesponsert|sponsorisé|patrocinado|sponsorizzato|sponsorowane|gesponsord)$/i
  const suggested = /^(suggested for you|suggested posts|suggested reels)$/i
  for (const article of doc.querySelectorAll('main article')) {
    if (!(article instanceof HTMLElement)) {
      continue
    }
    const labels = Array.from(article.querySelectorAll('span, a, h2, h3'))
      .slice(0, 80)
      .map((el) => el.textContent?.trim() ?? '')
      .filter((text) => text.length > 0 && text.length < 40)
    const name =
      article.querySelector('header a[href^="/"] span, header a[href^="/"]')?.textContent?.trim() ??
      ''
    if (
      article.querySelector('a[href^="https://www.facebook.com/ads/"]') ||
      labels.some((text) => ad.test(text))
    ) {
      folds.push({ box: article, kind: 'ad', name })
    } else if (labels.some((text) => suggested.test(text))) {
      folds.push({ box: article, kind: 'suggested', name })
    }
  }
  const home = path === '/'
  const search = win?.location.search ?? ''
  const following: SocialPage['following'] = !home
    ? null
    : /[?&]variant=following\b/.test(search)
      ? 'on'
      : { url: '/?variant=following' }
  return { folds, thread: [], home, following }
}
