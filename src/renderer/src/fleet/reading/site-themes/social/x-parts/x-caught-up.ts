// Forca fork: the caught-up line on X's Following timeline (fleet/plans/essential-sites.md, "X
// reading tools", FOR-457). Posts newer than the newest one seen by the end of your last visit get
// a small dot, and "You're caught up · seen at 18:40" sits above the first post you had seen.
//
// Visits: a visit is one stay on /home (a fresh load, or coming back from another page). At its
// start the page tells Forca ("visit"); Forca turns what was newest into `options.x.seen` for that
// visit and runs the script again. The page keeps that mark for the whole visit, so the dots and the
// line do not move while you read. Meanwhile it reports the newest post it shows ("seen",
// throttled), which becomes the mark for the next visit.
//
// Markup, both X web apps (Control Panel for Twitter, insin/control-panel-for-twitter, v5,
// script.js): the older app's Following tab is `nav [role="tablist"] > div:nth-child(2) >
// [role="tab"]`, its post id is in the `a[href*="/status/"]:has(time)` link and a repost carries
// `[data-testid="socialContext"]`; the newer app ("xweb") has `[data-pinned-timeline="following"]`,
// the post path in `[data-href]` around the article, and a repost has `icon-repost-fill` in the
// article's first child. Goes to the page as source text: self-contained, no imports or outside
// names.
import type { SocialKit } from '../social-types'

type CaughtUpVisit = {
  id: string
  /** True once the mark for this visit came back from Forca. */
  fixed: boolean
  base: { id: string; at: number } | null
  /** The first post already seen, once found: the line stays above it. */
  lineId: string
  sentId: string
  sentAt: number
}
type CaughtUpWindow = Window & { __forcaXVisit?: CaughtUpVisit }

export function xCaughtUp(doc: Document, kit: SocialKit): void {
  const win: CaughtUpWindow | null = doc.defaultView
  if (!win || !kit.options.tools.caughtUp) {
    return
  }
  if (win.location.pathname !== '/home') {
    win.__forcaXVisit = undefined
    return
  }
  // Post ids are snowflakes, too big for a Number: longer is newer, one length compares as text.
  const newer = (a: string, b: string): boolean =>
    a.length === b.length ? a > b : a.length > b.length
  // The visit begins when Following first shows during this stay on home.
  const tab =
    doc.querySelector('[role="tab"][data-pinned-timeline="following"]') ??
    doc.querySelector('nav div[role="tablist"] > div:nth-child(2) > [role="tab"]')
  const following =
    tab?.getAttribute('aria-selected') === 'true' || tab?.getAttribute('data-state') === 'active'
  if (!following) {
    return
  }

  let visit = win.__forcaXVisit
  if (!visit) {
    visit = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      fixed: false,
      base: null,
      lineId: '',
      sentId: '',
      sentAt: 0
    }
    win.__forcaXVisit = visit
    kit.send({ type: 'visit', visit: visit.id })
  }
  if (!visit.fixed && kit.options.x.seenVisit === visit.id) {
    visit.fixed = true
    visit.base = kit.options.x.seen
  }

  // The timeline's posts, top to bottom (an article inside another is its body or a quote).
  const posts: { row: HTMLElement; article: Element; id: string; repost: boolean }[] = []
  for (const article of doc.querySelectorAll('main article')) {
    if (article.parentElement?.closest('article')) {
      continue
    }
    const row = article.closest('[data-testid="cellInnerDiv"], li[data-index]')
    if (!(row instanceof HTMLElement) || row.hasAttribute('data-forca-s-fold')) {
      continue
    }
    const path =
      article.closest('[data-href]')?.getAttribute('data-href') ??
      article.querySelector('a[href*="/status/"]:has(time)')?.getAttribute('href') ??
      ''
    const id = /\/status\/(\d{1,25})/.exec(path)?.[1]
    if (id) {
      const repost = Boolean(
        article.querySelector('[data-testid="socialContext"]') ||
        (article.children.length > 1 &&
          article.firstElementChild?.querySelector('[data-icon="icon-repost-fill"]'))
      )
      posts.push({ row, article, id, repost })
    }
  }

  // Report the newest post shown: at once when it changes (at most every 2 s), else each minute.
  // A repost carries its original's id, which can be old, so reposts do not count.
  let newest = ''
  for (const post of posts) {
    if (!post.repost && newer(post.id, newest)) {
      newest = post.id
    }
  }
  const now = Date.now()
  if (newest && doc.visibilityState !== 'hidden') {
    const moved = newer(newest, visit.sentId)
    if ((moved && now - visit.sentAt >= 2000) || now - visit.sentAt >= 60_000) {
      visit.sentId = moved ? newest : visit.sentId
      visit.sentAt = now
      kit.send({ type: 'seen', id: visit.sentId, at: now })
    }
  }

  const base = visit.base
  if (!base) {
    return
  }
  // Dots on new posts. The line's place is found once: the first seen post right after a new one,
  // or the top post when nothing is new and the page is at its top (rows scrolled away are gone).
  let before: boolean | null = null
  for (const post of posts) {
    if (post.repost) {
      post.article.removeAttribute('data-forca-x-new')
      continue
    }
    const fresh = newer(post.id, base.id)
    if (fresh) {
      kit.mark(post.article, 'data-forca-x-new')
    } else {
      post.article.removeAttribute('data-forca-x-new')
      if (!visit.lineId && (before === true || (before === null && win.scrollY < 200))) {
        visit.lineId = post.id
      }
    }
    before = fresh
  }

  const target = visit.lineId
    ? (posts.find((post) => post.id === visit.lineId && !post.repost)?.row ?? null)
    : null
  const existing = doc.querySelector('[data-forca-s-line="caught-up"]')
  if (existing && existing.parentElement !== target) {
    existing.remove()
  }
  if (target && (!existing || existing.parentElement !== target)) {
    const at = new Date(base.at)
    const locale = kit.options.x.locale
    const time = at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    const day = at.toDateString() === new Date(now).toDateString()
    const when = day
      ? time
      : `${at.toLocaleDateString(locale, { month: 'short', day: 'numeric' })} ${time}`
    const el = kit.line('caught-up')
    el.textContent = kit.options.words.caughtUp.replace('{{time}}', when)
    target.prepend(el)
  }
}
