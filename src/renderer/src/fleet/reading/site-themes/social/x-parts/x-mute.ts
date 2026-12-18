// Forca fork: "Mute words" on X (fleet/plans/essential-sites.md, "X reading tools", FOR-456).
// Posts with a muted word or #topic (whole word, any case, quoted text too) fold to one line
// "Muted: <entry>"; "@handle" folds that person's reposts. Never the post whose page this is.
// Goes to the page as source text: self-contained, no imports or outside names.
//
// Markup follows Control Panel for Twitter (insin/control-panel-for-twitter, v5 script.js, read
// 2026-12-18): post text is [data-testid="tweetText"] in the older app and
// article div[dir="auto"].whitespace-pre-wrap in the newer one ("xweb", shouldMuteTweet); a repost
// carries [data-testid="socialContext"] inside the reposter's link in the older app, and an
// icon-repost-fill icon in the article's first child in the newer one (getTweetType).
import type { SocialKit } from '../social-types'

export function xMute(doc: Document, kit: SocialKit): void {
  const entries = kit.options.x.muted
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0)
  if (!kit.options.tools.mute || entries.length === 0) {
    return
  }
  const focusId =
    (doc.defaultView?.location.pathname ?? '').match(/^\/[A-Za-z0-9_]{1,15}\/status\/(\d+)/)?.[1] ??
    ''
  const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const words = entries
    .filter((entry) => !entry.startsWith('@'))
    .map((entry) => ({
      entry,
      match: new RegExp(`(^|[^\\p{L}\\p{N}_])${escape(entry)}(?=$|[^\\p{L}\\p{N}_])`, 'iu')
    }))
  const handles = entries.filter((entry) => /^@[a-z0-9_]{1,15}$/.test(entry))
  // The person who reposted this post, as "@handle", or '' when it is not a repost.
  const repostedBy = (article: Element): string => {
    const context = article.querySelector('[data-testid="socialContext"]')
    let link = context?.closest('a[href]') ?? null
    if (!context) {
      const head = article.children.length > 1 ? article.children[0] : null
      link = head?.querySelector('[data-icon="icon-repost-fill"]')
        ? head.querySelector('a[href^="/"]')
        : null
    }
    const handle = (link?.getAttribute('href') ?? '').match(/^\/([A-Za-z0-9_]{1,15})$/)?.[1]
    return handle ? `@${handle.toLowerCase()}` : ''
  }
  const nameOf = (row: Element): string =>
    row
      .querySelector('[data-testid="User-Name"] span, a[href^="/"]:not([href*="/status/"]) span')
      ?.textContent?.trim() ?? ''

  for (const row of doc.querySelectorAll('[data-testid="cellInnerDiv"], li[data-index]')) {
    const article = row.querySelector('article')
    const kind = row.getAttribute('data-forca-s-fold')
    if (!(row instanceof HTMLElement) || !article || (kind !== null && kind !== 'muted')) {
      continue
    }
    if (
      focusId &&
      (row.querySelector('[data-navigation-stop][tabindex="-1"], article[tabindex="-1"]') ||
        row.querySelector(
          `[data-href$="/status/${focusId}"], a[href$="/status/${focusId}"]:has(time)`
        ))
    ) {
      continue
    }
    const text = [
      ...row.querySelectorAll(
        '[data-testid="tweetText"], article div[dir="auto"][class~="whitespace-pre-wrap"]'
      )
    ]
      .filter((el) => !el.closest('form'))
      .map((el) =>
        [
          el.textContent ?? '',
          ...[...el.querySelectorAll('img[alt]')].map((img) => img.getAttribute('alt'))
        ].join(' ')
      )
      .join('\n')
    const by = repostedBy(article)
    const hit =
      words.find((word) => word.match.test(text))?.entry ?? handles.find((handle) => handle === by)
    if (hit) {
      kit.fold(row, 'muted', nameOf(row), kit.options.words.muted.replace('{{entry}}', hit))
    }
  }
}
