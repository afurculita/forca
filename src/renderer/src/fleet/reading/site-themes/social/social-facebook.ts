// Forca fork: everything Forca knows about Facebook's page (fleet/plans/essential-sites.md,
// step 4, LOCAL-398). Facebook hides its "Sponsored" label from plain text matching by putting
// invisible characters between the letters, so labels are read as visible text with those taken
// out (Social Fixer's filters, 2026-11-26); ads also link to /ads/about. Suggestions and Reels
// follow FB Clean My Feeds and Social Fixer. `readFacebookPage` goes to the page as source text:
// self-contained, no imports or outside names.
import type { SocialKind, SocialPage } from './social-types'

/** Reaction counts under a post (comment and share counts have no stable mark). */
export const FACEBOOK_COUNT_SELECTOR =
  'span[role="toolbar"] ~ div div[role="button"] > span[aria-hidden] > span:not([class]) > span[class]'

/** The Reels button in the top bar, hidden with suggestions. */
export const FACEBOOK_SUGGESTED_LINKS = '[role="banner"] [role="navigation"] a[href*="/reel/"]'

export function readFacebookPage(doc: Document): SocialPage {
  const path = doc.defaultView?.location.pathname ?? ''
  const folds: SocialPage['folds'] = []
  const seen = new Set<Element>()
  const ad =
    /^(sponsored|sponsorizat|gesponsert|sponsorisé|patrocinado|sponsorizzato|sponsorowane|gesponsord)$/i
  const suggested =
    /^(suggested for you|suggested groups|people you may know|because you viewed.*)$/i
  const reels = /^(reels and short videos|reels)$/i
  const plain = (el: Element): string => {
    const visible = el instanceof HTMLElement ? el.innerText : (el.textContent ?? '')
    return visible
      .replace(/[\u034f\u2060\u200b-\u200d\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const posts = doc.querySelectorAll(
    '[role="feed"] > div, div[aria-posinset], div[data-pagelet*="FeedUnit_"]'
  )
  for (const post of posts) {
    // The outermost post block: a feed child can wrap an aria-posinset block.
    const box = post.parentElement?.closest('div[aria-posinset], [role="feed"] > div') ?? post
    if (!(box instanceof HTMLElement) || seen.has(box)) {
      continue
    }
    seen.add(box)
    let kind: SocialKind | null = null
    if (box.querySelector('a[aria-label][href*="/ads/"][href*="/about"]')) {
      kind = 'ad'
    }
    if (
      !kind &&
      (box.querySelector('a[href="/reel/?s=ifu_see_more"]') ||
        box.querySelectorAll('a[href*="/reel/"]').length > 4)
    ) {
      kind = 'reels'
    }
    if (
      !kind &&
      box.querySelector(
        'a[href*="/groups/discover"], [aria-hidden] [href*="friends/suggestions"], [role="region"][aria-label*="eople"][aria-label*="now"]'
      )
    ) {
      kind = 'suggested'
    }
    if (!kind) {
      const labels = Array.from(
        box.querySelectorAll('[role="link"], [role="button"], h2, h3, h4, span')
      )
        .filter((el) => (el.textContent?.length ?? 0) < 60)
        .slice(0, 60)
      for (const label of labels) {
        const text = plain(label)
        if (ad.test(text)) {
          kind = 'ad'
          break
        }
        if (suggested.test(text)) {
          kind = 'suggested'
          break
        }
        if (reels.test(text)) {
          kind = 'reels'
          break
        }
      }
    }
    if (kind) {
      const name =
        box.querySelector(':is(h2, h3, h4) :is(a, strong, span)')?.textContent?.trim() ?? ''
      folds.push({ box, kind, name })
    }
  }
  return { folds, thread: [], home: path === '/' || path === '/home.php', following: null }
}
