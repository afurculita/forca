// Forca fork: a long X thread as one article (fleet/plans/essential-sites.md, step 4, LOCAL-398).
// The X page script marks the author's own posts at the top of a status page
// (`data-forca-x-thread-post`, site-themes/social/social-guest.ts), so this adapter only reads the
// marked posts: their text and pictures, joined, with the replies left out. Goes to the page as
// source text (see reading-guest-kit.ts): no imports, no classes, no named inner functions.
import type { GuestThread, ReadingKit } from './reading-guest-kit'

export function readXThread(doc: Document, _kit: ReadingKit): GuestThread | null {
  const posts = Array.from(doc.querySelectorAll('[data-forca-x-thread-post]'))
  if (posts.length < 2) {
    return null
  }
  const body = doc.createElement('div')
  for (const post of posts) {
    const text = post.querySelector(
      '[data-testid="tweetText"], div[lang], div[dir="auto"][class~="whitespace-pre-wrap"]'
    )
    if (text) {
      const para = doc.createElement('p')
      for (const child of Array.from(text.childNodes)) {
        para.append(child.cloneNode(true))
      }
      body.append(para)
    }
    for (const img of post.querySelectorAll('img[src*="/media/"]')) {
      const figure = doc.createElement('figure')
      figure.append(img.cloneNode(true))
      body.append(figure)
    }
  }
  const first = posts[0]
  const opening = (body.querySelector('p')?.textContent ?? '').trim().split('\n')[0] ?? ''
  const title = opening.length > 100 ? `${opening.slice(0, 99)}…` : opening || doc.title
  return {
    site: 'X',
    title,
    author: first.querySelector('[data-testid="User-Name"] span')?.textContent?.trim() ?? '',
    time: first.querySelector('time')?.getAttribute('datetime') ?? undefined,
    head: first,
    body,
    comments: []
  }
}
