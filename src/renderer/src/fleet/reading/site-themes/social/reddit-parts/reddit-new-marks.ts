// Forca fork: Reddit's new-comment marks (fleet/plans/essential-sites.md, step 5, FOR-399). Tells
// Forca a visit to a thread began; on a later visit, comments written since the last one get a dot
// and a line over the comments says how many. `since` changes only when a new visit begins, so the
// marks stay put while you read. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

type VisitWindow = Window & { __forcaRedditVisit?: string }

export const redditNewMarks: SocialPart = (doc, kit) => {
  const win: VisitWindow | null = doc.defaultView
  const thread = /\/comments\/([a-z0-9]{3,12})(\/|$)/i.exec(win?.location.pathname ?? '')?.[1]
  if (!win || !thread || !kit.options.tools.newMarks) {
    return
  }
  if (win.__forcaRedditVisit !== thread) {
    win.__forcaRedditVisit = thread
    kit.send({ type: 'reddit-visit', thread: thread.toLowerCase() })
  }
  const since = kit.options.reddit?.since ?? null
  if (since === null) {
    return
  }
  const old = win.location.hostname === 'old.reddit.com'
  let count = 0
  // New Reddit puts the time on the comment; old Reddit in its tagline.
  const comments = old
    ? doc.querySelectorAll('.commentarea .thing.comment')
    : doc.querySelectorAll('shreddit-comment[created]')
  for (const comment of comments) {
    const stamp = old
      ? comment.querySelector(':scope > .entry .tagline time[datetime]')?.getAttribute('datetime')
      : comment.getAttribute('created')
    const at = Date.parse(stamp ?? '')
    if (Number.isFinite(at) && at > since) {
      count++
      if (!comment.hasAttribute('data-forca-r-new')) {
        kit.mark(comment, 'data-forca-r-new')
      }
    }
  }
  const anchor = old
    ? doc.querySelector('.commentarea > .sitetable')
    : doc.querySelector('shreddit-comment-tree')
  let line = doc.querySelector('[data-forca-s-line="new-since"]')
  if (count === 0 || !anchor) {
    line?.remove()
    return
  }
  if (!line) {
    line = kit.line('new-since')
    anchor.before(line)
  }
  const date = new Date(since)
  const today = new Date().toDateString() === date.toDateString()
  const time = date.toLocaleString(kit.options.reddit?.locale || undefined, {
    ...(today ? {} : { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit'
  })
  const text = kit.options.words.newSince
    .replace('{{count}}', String(count))
    .replace('{{time}}', time)
  if (line.textContent !== text) {
    line.textContent = text
  }
}
