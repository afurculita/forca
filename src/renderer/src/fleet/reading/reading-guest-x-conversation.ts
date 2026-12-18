// Forca fork: an X conversation as a forum thread (fleet/plans/essential-sites.md, "X reading
// tools", FOR-458). The X tool marks <html> with the status id (site-themes/social/x-parts/
// x-conversation.ts); this reads only then. The focal post is the post, the posts it answers are
// quoted above it, and the replies below it nest by X's reply chains. X draws a chain as posts in a
// row joined by a line: the older app puts a 2px line over the avatar of a post that answers the
// one before it; the newer app ("xweb") puts a whole chain in one li[data-index] (Control Panel for
// Twitter, insin/control-panel-for-twitter, v5, script.js: isReplyToPreviousTweet,
// getTimelineItemType, 2026-12-18). Each post in a chain nests one deeper, unless its author goes
// on from their own post. Noise (emoji only, or one or two short words, no media) at the end of a
// chain is left out. Goes to the page as source text (see reading-guest-kit.ts): no imports, no
// classes, no named inner functions.
import type { GuestComment, GuestThread, ReadingKit } from './reading-guest-kit'

export function readXConversation(doc: Document, kit: ReadingKit): GuestThread | null {
  const id = doc.documentElement.getAttribute('data-forca-x-conversation') ?? ''
  const win = doc.defaultView
  if (!id || !win || !win.location.pathname.includes(`/status/${id}`)) {
    return null
  }
  const TEXT = '[data-testid="tweetText"], div[dir="auto"][class~="whitespace-pre-wrap"], div[lang]'
  const MEDIA =
    'img[src*="/media/"], video, [data-testid="tweetPhoto"], [data-testid="videoPlayer"], [data-testid="card.wrapper"], [data-slot="embedded-tweet-frame"], a[href^="https://t.co/"]'
  const pathOf = (post: Element): string =>
    post.closest('[data-href]')?.getAttribute('data-href') ??
    post.querySelector('a[href*="/status/"]:has(time)')?.getAttribute('href') ??
    ''
  const handleOf = (post: Element): string => pathOf(post).split('/')[1] ?? ''
  const nameOf = (post: Element): string => {
    const old = post.querySelector('[data-testid="User-Name"] span')?.textContent?.trim()
    if (old) {
      return old
    }
    const handle = handleOf(post).toLowerCase()
    for (const link of Array.from(post.querySelectorAll('a[href]'))) {
      const text = link.textContent?.trim() ?? ''
      if (link.getAttribute('href')?.toLowerCase() === `/${handle}` && text && text[0] !== '@') {
        return text
      }
    }
    return handle ? `@${handleOf(post)}` : ''
  }
  // The older app: a 2px line over the avatar joins a post to the one before it.
  const repliesToPrevious = (post: Element): boolean => {
    let el: Element | null = post
    for (let i = 0; i < 6 && el; i++) {
      el = el.firstElementChild
    }
    return el !== null && win.getComputedStyle(el).width === '2px'
  }
  const noise = (post: Element): boolean => {
    if (post.querySelector(MEDIA)) {
      return false
    }
    const text = (post.querySelector(TEXT)?.textContent ?? '').trim()
    if (!/[\p{L}\p{N}]/u.test(text)) {
      return true
    }
    const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word))
    return words.length <= 2 && words.join('').length <= 12
  }

  type Found = { post: Element; row: Element; chained: boolean }
  const found: Found[] = []
  for (const row of Array.from(
    doc.querySelectorAll('main [data-testid="cellInnerDiv"], main li[data-index]')
  )) {
    // Folded by the page tools (ads, suggestions): not part of the talk.
    if (row.hasAttribute('data-forca-s-fold')) {
      continue
    }
    // "Discover more" and other headed sections end the replies.
    if (
      found.length > 0 &&
      Array.from(row.querySelectorAll('h2')).some((heading) => !heading.closest('article'))
    ) {
      break
    }
    const posts = Array.from(row.querySelectorAll('article')).filter(
      (post) => !post.parentElement?.closest('article')
    )
    posts.forEach((post, index) => {
      found.push({ post, row, chained: index > 0 || repliesToPrevious(post) })
    })
  }
  const focalAt = found.findIndex(
    (item) =>
      item.post.matches('[tabindex="-1"]') ||
      item.post.parentElement?.matches('[data-navigation-stop][tabindex="-1"]') === true ||
      pathOf(item.post).split('/')[3] === id
  )
  if (focalAt === -1) {
    return null
  }
  const focal = found[focalAt].post
  const author = nameOf(focal)

  // The post: the posts it answers as quotes, then its own text and pictures.
  const body = doc.createElement('div')
  for (const item of found.slice(0, focalAt)) {
    const quote = doc.createElement('blockquote')
    const who = doc.createElement('p')
    who.textContent = nameOf(item.post)
    quote.append(who)
    const text = item.post.querySelector(TEXT)
    if (text) {
      quote.append(text.cloneNode(true))
    }
    body.append(quote)
  }
  const text = focal.querySelector(TEXT)
  if (text) {
    const para = doc.createElement('p')
    for (const child of Array.from(text.childNodes)) {
      para.append(child.cloneNode(true))
    }
    body.append(para)
  }
  for (const img of Array.from(focal.querySelectorAll('img[src*="/media/"]'))) {
    const figure = doc.createElement('figure')
    figure.append(img.cloneNode(true))
    body.append(figure)
  }

  // The replies, chain by chain.
  const comments: GuestComment[] = []
  let chain: (GuestComment & { handle: string; noise: boolean })[] = []
  const flush = (): void => {
    while (chain.at(-1)?.noise) {
      chain.pop()
    }
    comments.push(...chain)
    chain = []
  }
  for (const item of found.slice(focalAt + 1)) {
    if (!item.chained) {
      flush()
    }
    const last = chain.at(-1)
    const handle = handleOf(item.post).toLowerCase()
    const name = nameOf(item.post)
    const time = item.post.querySelector('time')
    chain.push({
      row: item.post,
      body: item.post.querySelector(TEXT),
      author: name,
      age: kit.line(time),
      time: time?.getAttribute('datetime') ?? '',
      depth: last ? Math.min(last.depth + (last.handle === handle ? 0 : 1), 5) : 0,
      handle,
      noise: name !== author && noise(item.post)
    })
  }
  flush()

  const opening = (text?.textContent ?? '').trim().split('\n')[0] ?? ''
  const time = focal.querySelector('time')
  return {
    site: 'X',
    title: opening.length > 100 ? `${opening.slice(0, 99)}…` : opening || doc.title,
    author,
    age: kit.line(time),
    time: time?.getAttribute('datetime') ?? '',
    head: focal,
    body,
    comments
  }
}
