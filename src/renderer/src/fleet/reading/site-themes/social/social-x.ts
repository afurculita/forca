// Forca fork: everything Forca knows about X's page (fleet/plans/essential-sites.md, step 4,
// LOCAL-398). X serves two web apps in 2026: the older one marks things with data-testid, the newer
// one ("xweb") with data-icon, data-href and li[data-index]. Each lookup has both forms. Selectors
// follow Control Panel for Twitter (insin/control-panel-for-twitter, v5, 2026-12-17).
// `readXPage` goes to the page as source text: self-contained, no imports or outside names.
import type { SocialKind, SocialPage } from './social-types'

/** Reply, repost, like and view counts, and following / follower numbers. */
export const X_COUNT_SELECTOR = [
  '[role="group"] button:is([data-testid="reply"], [data-testid$="retweet"], [data-testid$="like"]) span',
  '[role="group"] > div:has(> a[href$="/analytics"]) span',
  '[data-engagement-action] .x-engagement-pill > span:has(.x-animated-count-visual)',
  'a:is([href$="/following"], [href$="/followers"], [href$="/verified_followers"]) > span:first-child'
].join(', ')

export function readXPage(doc: Document): SocialPage {
  const path = doc.defaultView?.location.pathname ?? ''
  const folds: SocialPage['folds'] = []
  const seen = new Set<Element>()
  // A timeline row: the older app's cell, or the newer app's list item.
  const rowOf = (el: Element): HTMLElement | null => {
    const row = el.closest('[data-testid="cellInnerDiv"], li[data-index]')
    return row instanceof HTMLElement ? row : null
  }
  const nameOf = (row: Element): string =>
    row
      .querySelector('[data-testid="User-Name"] span, a[href^="/"]:not([href*="/status/"]) span')
      ?.textContent?.trim() ?? ''
  const add = (box: HTMLElement | null, kind: SocialKind): void => {
    if (box && !seen.has(box)) {
      seen.add(box)
      folds.push({ box, kind, name: kind === 'ad' ? nameOf(box) : '' })
    }
  }

  // Promoted: the older app wraps them in placementTracking; the newer one puts a short "Ad" link
  // right before the More button, and a rocket on boosted posts.
  for (const el of doc.querySelectorAll(
    '[data-testid="placementTracking"] article, article:has([data-icon="icon-rocket"])'
  )) {
    add(rowOf(el), 'ad')
  }
  for (const link of doc.querySelectorAll(
    'article a[href]:has(+ button use[href="#icon-more-dots-hor"])'
  )) {
    const text = link.textContent?.trim() ?? ''
    if (text.length > 0 && text.length < 12 && !link.querySelector('time')) {
      add(rowOf(link), 'ad')
    }
  }
  // "Who to follow" in a timeline: its heading row, its people and its "Show more" row.
  if (!/\/(followers|following|verified_followers|lists|search|i\/connect_people)/.test(path)) {
    for (const el of doc.querySelectorAll(
      '[data-testid="cellInnerDiv"]:has([data-testid="UserCell"]), [data-testid="cellInnerDiv"]:has(a[href^="/i/connect_people"]), li[data-index]:has(.x-avatar):has(a[href^="/i/connect_people"])'
    )) {
      const row = rowOf(el)
      const heading = row?.previousElementSibling
      if (
        heading instanceof HTMLElement &&
        heading.querySelector('h2') &&
        !heading.querySelector('article')
      ) {
        add(heading, 'suggested')
      }
      add(row, 'suggested')
    }
  }
  // "Who to follow" in the side column.
  for (const el of doc.querySelectorAll(
    '[data-testid="sidebarColumn"] aside:has(a[href^="/i/connect_people"]), main + aside section:has([data-who-to-follow], a[href^="/i/connect_people"])'
  )) {
    add(el instanceof HTMLElement ? el : null, 'suggested')
  }

  // A thread: the author's own posts at the top of a status page, in a row.
  const thread: HTMLElement[] = []
  const status = path.match(/^\/([A-Za-z0-9_]{1,15})\/status\/\d+/)
  if (status) {
    const author = status[1].toLowerCase()
    for (const article of doc.querySelectorAll('main article')) {
      const own =
        article.closest('[data-href]')?.getAttribute('data-href') ??
        article.querySelector('a[href*="/status/"]:has(time)')?.getAttribute('href') ??
        ''
      if (own.split('/')[1]?.toLowerCase() !== author || !(article instanceof HTMLElement)) {
        break
      }
      thread.push(article)
    }
  }

  // Home's Following tab, in either app.
  const home = path === '/home'
  let following: SocialPage['following'] = null
  if (home) {
    const tab =
      doc.querySelector('main [role="tab"][data-pinned-timeline="following"]') ??
      doc.querySelector('nav div[role="tablist"] > div:nth-child(2) > [role="tab"]')
    if (tab instanceof HTMLElement) {
      const on =
        tab.getAttribute('aria-selected') === 'true' || tab.getAttribute('data-state') === 'active'
      following = on ? 'on' : { click: tab }
    }
  }
  return { folds, thread, home, following }
}
