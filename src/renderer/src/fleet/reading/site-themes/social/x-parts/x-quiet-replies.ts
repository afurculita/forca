// Forca fork: "Quiet replies" on X (fleet/plans/essential-sites.md, "X reading tools", FOR-456).
// On a post's page, replies X boosts because the account pays (Premium) and replies of only emoji
// or one or two short words, with no media, fold to one line. Never the post itself or its
// author's replies. Goes to the page as source text: self-contained, no imports or outside names.
//
// Markup follows Control Panel for Twitter (insin/control-panel-for-twitter, v5 script.js, read
// 2026-12-18): the older app's focused post is the article with tabindex -1, its Premium tick is
// svg[data-testid="icon-verified"] whose React props say isBlueVerified with no verifiedType
// (getVerifiedType); the newer app ("xweb") marks the focused post
// [data-navigation-stop][tabindex="-1"] and the tick use[href="#icon-verified-premium-color"]
// (createIndividualTweetTimelineProcessor).
import type { SocialKit } from '../social-types'

export function xQuietReplies(doc: Document, kit: SocialKit): void {
  const path = doc.defaultView?.location.pathname ?? ''
  const status = path.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/)
  if (!kit.options.tools.quietReplies || !status) {
    return
  }
  const author = status[1].toLowerCase()
  const focusId = status[2]
  const QUOTE = '[data-slot="embedded-tweet-frame"], article [role="link"]'
  // Every post in a row, as [handle, id], from the newer app's data-href or the time link.
  const postsOf = (row: Element): string[][] => {
    const links = [
      ...[...row.querySelectorAll('[data-href*="/status/"]')].map((el) =>
        el.getAttribute('data-href')
      ),
      ...[...row.querySelectorAll('article a[href*="/status/"]:has(time)')].map((el) =>
        el.getAttribute('href')
      )
    ]
    const posts = new Map<string, string>()
    for (const link of links) {
      const match = (link ?? '').match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/)
      if (match) {
        posts.set(match[2], match[1].toLowerCase())
      }
    }
    return [...posts].map(([id, handle]) => [handle, id])
  }
  const reactProps = (el: Element | null | undefined): unknown => {
    const key = el ? Object.keys(el).find((name) => name.startsWith('__reactProps$')) : undefined
    return el && key ? Reflect.get(el, key) : undefined
  }
  const dig = (value: unknown, keys: (string | number)[]): unknown =>
    keys.reduce<unknown>(
      (at, key) => (typeof at === 'object' && at !== null ? Reflect.get(at, key) : undefined),
      value
    )
  // A Premium (paid) tick on the reply's own name, not on a quoted post's.
  const paid = (article: Element): boolean => {
    for (const use of article.querySelectorAll('use[href^="#icon-verified-"]')) {
      if (!use.closest(QUOTE)) {
        return use.getAttribute('href') === '#icon-verified-premium-color'
      }
    }
    const tick = article.querySelector('[data-testid="User-Name"] svg[data-testid="icon-verified"]')
    if (!tick || tick.closest(QUOTE)) {
      return false
    }
    const badge = dig(reactProps(tick.parentElement?.parentElement), [
      'children',
      'props',
      'children',
      0,
      0,
      'props'
    ])
    if (typeof badge === 'object' && badge !== null) {
      const label = dig(badge, ['affiliateBadgeInfo', 'userLabelType'])
      return (
        dig(badge, ['isBlueVerified']) === true &&
        !dig(badge, ['verifiedType']) &&
        label !== 'BusinessLabel'
      )
    }
    // No React props: the gold (business) tick is drawn with a gradient, the blue one is not.
    return !tick.querySelector('linearGradient')
  }
  // Only emoji, or one or two short words, and nothing else: no media, link or quoted post.
  const short = (article: Element): boolean => {
    const text = [
      ...article.querySelectorAll(
        '[data-testid="tweetText"], div[dir="auto"][class~="whitespace-pre-wrap"]'
      )
    ].find((el) => !el.closest(QUOTE) && !el.closest('form'))
    if (
      !text ||
      article.querySelector(
        `${QUOTE}, video, a[href^="https://t.co/"], [data-testid="card.wrapper"], [data-testid="tweetPhoto"], img[src*="/media/"], img[src*="video_thumb"], img[src*="/card_img/"]`
      )
    ) {
      return false
    }
    const words = (text.textContent ?? '')
      .replace(/(^|\s)@[A-Za-z0-9_]{1,15}/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((word) => /[\p{L}\p{N}]/u.test(word))
    return words.length <= 2 && words.join('').length <= 16
  }
  const nameOf = (row: Element): string =>
    row
      .querySelector('[data-testid="User-Name"] span, a[href^="/"]:not([href*="/status/"]) span')
      ?.textContent?.trim() ?? ''

  // Rows before and including the post itself are its thread; replies come after.
  let replies = false
  for (const row of doc.querySelectorAll(
    'main [data-testid="cellInnerDiv"], main li[data-index]'
  )) {
    const article = row.querySelector('article')
    if (!(row instanceof HTMLElement) || !article) {
      continue
    }
    const posts = postsOf(row)
    if (!replies) {
      replies =
        row.querySelector('article[tabindex="-1"], [data-navigation-stop][tabindex="-1"]') !==
          null || posts.some(([, id]) => id === focusId)
      continue
    }
    const kind = row.getAttribute('data-forca-s-fold')
    if (
      posts.length === 0 ||
      posts.some(([handle, id]) => handle === author || id === focusId) ||
      (kind !== null && kind !== 'quiet')
    ) {
      continue
    }
    const reason = paid(article)
      ? kit.options.words.paidReply
      : posts.length === 1 && short(article)
        ? kit.options.words.shortReply
        : ''
    if (reason) {
      kit.fold(row, 'quiet', nameOf(row), reason)
    }
  }
}
