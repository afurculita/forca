// Forca fork: small site adapters that read a discussion's comment tree straight from the page,
// before Readability flattens it (fleet/plans/reading-mode.md, "Threads built"). Each one is data
// only: it finds the post and the comments by the site's markup and returns null when the markup
// does not match, so the page falls back to the plain article view. These go to the page as source
// text (see reading-guest-kit.ts): no imports, no classes, no named inner functions.
import type { GuestComment, GuestThread, ReadingKit } from './reading-guest-kit'

/** Hacker News item pages: comment rows, depth from the indent cell. */
export function readHackerNews(doc: Document, kit: ReadingKit): GuestThread | null {
  const fat = doc.querySelector('table.fatitem')
  const rows = Array.from(doc.querySelectorAll('tr.athing.comtr'))
  if (!fat || (rows.length === 0 && !fat.querySelector('.toptext, .commtext'))) {
    return null
  }
  const titleLink = fat.querySelector('.titleline > a')
  const sub = fat.querySelector('.subtext, .subline')
  const href = kit.url(titleLink?.getAttribute('href'))
  const age = sub?.querySelector('.age')
  const comments: GuestComment[] = rows.map((row) => {
    const indent = row.querySelector('td.ind')
    const spacer = Number(indent?.querySelector('img')?.getAttribute('width') ?? 0) / 40
    const depth = Number(indent?.getAttribute('indent') ?? spacer)
    const head = row.querySelector('.comhead')
    const text = row.querySelector('.commtext')
    const when = head?.querySelector('.age')
    return {
      row,
      body: text,
      // Hacker News dropped the hnuser class (2026): a name is the link to the user's page.
      author: kit.line(head?.querySelector('.hnuser, a[href^="user?id="]')),
      age: kit.line(when),
      time: (when?.getAttribute('title') ?? '').split(' ')[0],
      depth: Number.isFinite(depth) ? depth : 0,
      // Dead and flagged comments keep only their place, for their replies.
      dead: !text || text.classList.contains('cdd') || /\[(dead|flagged)\]/.test(kit.line(head))
    }
  })
  return {
    site: 'Hacker News',
    title: kit.line(titleLink) || doc.title.replace(/ \| Hacker News$/, ''),
    author: kit.line(sub?.querySelector('.hnuser, a[href^="user?id="]')),
    age: kit.line(age),
    time: (age?.getAttribute('title') ?? '').split(' ')[0],
    score: kit.num(kit.line(sub?.querySelector('.score'))),
    // Ask and Show posts link to themselves; only an outside address is an article to read.
    linkUrl: href && new URL(href).pathname !== '/item' ? href : '',
    head: fat,
    body: fat.querySelector('.toptext') ?? fat.querySelector('.commtext'),
    comments,
    moreUrl: kit.url(doc.querySelector('a.morelink')?.getAttribute('href'))
  }
}

/** Reddit: the new site's shreddit elements, or old.reddit's nested .comment things. */
export function readReddit(doc: Document, kit: ReadingKit): GuestThread | null {
  const outside = (value: string | null | undefined): string => {
    const href = kit.url(value)
    return href && !/(^|\.)(reddit\.com|redd\.it)$/.test(new URL(href).hostname) ? href : ''
  }
  const fresh = Array.from(doc.querySelectorAll('shreddit-comment'))
  const post = doc.querySelector('shreddit-post')
  if (post || fresh.length > 0) {
    return {
      site: 'Reddit',
      title: post?.getAttribute('post-title') ?? kit.line(doc.querySelector('h1')),
      author: post?.getAttribute('author') ?? '',
      age: kit.line(post?.querySelector('faceplate-timeago, time')),
      time: post?.getAttribute('created-timestamp') ?? '',
      score: kit.num(post?.getAttribute('score')),
      linkUrl: outside(post?.getAttribute('content-href')),
      head: post,
      body: post?.querySelector('[slot="text-body"]') ?? null,
      comments: fresh.map((node) => ({
        row: node,
        body: kit.own(node, '[slot="comment"]', 'shreddit-comment'),
        author: node.getAttribute('author') ?? '',
        age: kit.line(kit.own(node, 'faceplate-timeago, time', 'shreddit-comment')),
        time: node.getAttribute('created') ?? '',
        depth: Number(node.getAttribute('depth') ?? 0) || 0,
        score: kit.num(node.getAttribute('score')),
        dead: node.hasAttribute('is-comment-deleted') || node.getAttribute('author') === '[deleted]'
      }))
    }
  }
  const old = Array.from(doc.querySelectorAll('.commentarea .thing.comment'))
  const link = doc.querySelector('.sitetable .thing.link')
  if (!link && old.length === 0) {
    return null
  }
  const entryOf = (node: Element): Element | null =>
    Array.from(node.children).find((child) => child.classList.contains('entry')) ?? null
  return {
    site: 'Reddit',
    title: kit.line(link?.querySelector('a.title')) || doc.title,
    author: link?.getAttribute('data-author') ?? kit.line(link?.querySelector('.tagline .author')),
    age: kit.line(link?.querySelector('.tagline time')),
    time: link?.querySelector('.tagline time')?.getAttribute('datetime') ?? '',
    score: kit.num(link?.getAttribute('data-score')),
    linkUrl: outside(link?.getAttribute('data-url')),
    head: link,
    body: link?.querySelector('.usertext-body .md') ?? null,
    comments: old.map((node) => {
      const entry = entryOf(node)
      let depth = 0
      let up = node.parentElement?.closest('.thing.comment')
      while (up) {
        depth++
        up = up.parentElement?.closest('.thing.comment')
      }
      const score = entry?.querySelector('.score.unvoted')
      return {
        row: node,
        body: entry?.querySelector('.usertext-body .md') ?? null,
        author: node.getAttribute('data-author') ?? kit.line(entry?.querySelector('.author')),
        age: kit.line(entry?.querySelector('time')),
        time: entry?.querySelector('time')?.getAttribute('datetime') ?? '',
        depth,
        score: kit.num(score?.getAttribute('title') ?? kit.line(score)),
        dead: node.classList.contains('deleted')
      }
    })
  }
}

/** Lobsters: the story, then nested comment subtrees. */
export function readLobsters(doc: Document, kit: ReadingKit): GuestThread | null {
  const nodes = Array.from(doc.querySelectorAll('div.comment[data-shortid]'))
  const story = doc.querySelector('.story')
  if (!story || (nodes.length === 0 && !doc.querySelector('.story_text'))) {
    return null
  }
  const authorOf = (node: Element | null): string =>
    Array.from(node?.querySelectorAll('.byline a[href^="/~"], .byline a[href^="/u/"]') ?? [])
      .map((anchor) => kit.line(anchor))
      .find(Boolean) ?? ''
  const titleLink = story.querySelector('.link a, a.u-url')
  return {
    site: 'Lobsters',
    title: kit.line(titleLink) || doc.title,
    author: authorOf(story),
    age: kit.line(story.querySelector('.byline time, .byline span[title]')),
    score: kit.num(kit.line(story.querySelector('.score'))),
    linkUrl: kit.url(titleLink?.getAttribute('href')).includes('/s/')
      ? ''
      : kit.url(titleLink?.getAttribute('href')),
    head: story,
    body: doc.querySelector('.story_text'),
    comments: nodes.map((node) => {
      let depth = 0
      let up = node.closest('li.comments_subtree')
      while (up) {
        depth++
        up = up.parentElement?.closest('li.comments_subtree') ?? null
      }
      const when = node.querySelector('.byline time, .byline span[title]')
      return {
        row: node,
        body: node.querySelector('.comment_text'),
        author: authorOf(node),
        age: kit.line(when),
        time: when?.getAttribute('title') ?? when?.getAttribute('datetime') ?? '',
        depth,
        score: kit.num(kit.line(node.querySelector('.score')))
      }
    })
  }
}
