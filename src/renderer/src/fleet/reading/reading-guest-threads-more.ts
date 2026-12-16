// Forca fork: more site adapters for discussion pages (see reading-guest-threads.ts): GitHub issues,
// pull requests and discussions, Stack Overflow and the Stack Exchange sites, and Discourse forums.
// Data only, null when the markup does not match. Sent to the page as source text: no imports, no
// classes, no named inner functions.
import type { GuestComment, GuestThread, ReadingKit } from './reading-guest-kit'

/** GitHub issues, pull requests and discussions: the opening post, then timeline comments. */
export function readGitHub(doc: Document, kit: ReadingKit): GuestThread | null {
  const title = doc.querySelector(
    '[data-testid="issue-title"], .js-issue-title, .gh-header-title .markdown-title, .gh-header-title'
  )
  if (!title) {
    return null
  }
  const used = new Set<Element>()
  const found: GuestComment[] = []
  const bodies = doc.querySelectorAll(
    '.timeline-comment .comment-body, .react-issue-comment [data-testid="markdown-body"], ' +
      '[data-testid="issue-viewer-issue-container"] [data-testid="markdown-body"], ' +
      '[data-testid="comment-viewer-outer-box"] [data-testid="markdown-body"]'
  )
  for (const body of Array.from(bodies)) {
    const box =
      body.closest(
        '.timeline-comment, .react-issue-comment, [data-testid="issue-viewer-issue-container"], ' +
          '[data-testid="comment-viewer-outer-box"]'
      ) ?? body
    if (used.has(box)) {
      continue
    }
    used.add(box)
    const time = box.querySelector('relative-time')
    found.push({
      row: box,
      body,
      author: kit.line(
        box.querySelector(
          'a.author, [data-testid="issue-body-header-author"], [data-testid="avatar-link"], ' +
            'a[data-hovercard-type="user"]:not(:empty)'
        )
      ),
      age: kit.line(time) || (time?.getAttribute('title') ?? ''),
      time: time?.getAttribute('datetime') ?? '',
      // Discussions nest replies under an answer.
      depth: box.closest('.discussion-nested-comment-timeline-item, [data-testid="nested-comment"]')
        ? 1
        : 0
    })
  }
  const [post, ...comments] = found
  if (!post) {
    return null
  }
  return {
    site: 'GitHub',
    title: kit.line(title),
    author: post.author,
    age: post.age,
    time: post.time,
    head: post.row,
    body: post.body,
    comments
  }
}

/** Stack Overflow and Stack Exchange: the question, then answers with the accepted one first. */
export function readStackExchange(doc: Document, kit: ReadingKit): GuestThread | null {
  const question = doc.querySelector('#question, .question[data-questionid]')
  const questionBody = question?.querySelector('.js-post-body, .s-prose')
  if (!question || !questionBody) {
    return null
  }
  const ownerOf = (post: Element): { author: string; age: string; time: string } => {
    const signatures = Array.from(post.querySelectorAll('.post-signature'))
    const owner =
      signatures.find((node) => node.classList.contains('owner')) ?? signatures.at(-1) ?? null
    const when = owner?.querySelector('.relativetime')
    return {
      author: kit.line(owner?.querySelector('.user-details a, .user-details [itemprop="name"]')),
      age: kit.line(when),
      time: when?.getAttribute('title') ?? ''
    }
  }
  const scoreOf = (post: Element): number | null =>
    kit.num(post.getAttribute('data-score') ?? kit.line(post.querySelector('.js-vote-count')))
  const remarksOn = (post: Element, depth: number): GuestComment[] =>
    Array.from(post.querySelectorAll('.comments .comment, li.comment')).map((node) => ({
      row: node,
      body: node.querySelector('.comment-copy'),
      author: kit.line(node.querySelector('.comment-user')),
      age: kit.line(node.querySelector('.comment-date')),
      depth,
      score: kit.num(kit.line(node.querySelector('.comment-score')))
    }))
  const answers = Array.from(doc.querySelectorAll('#answers .answer, .answer[data-answerid]'))
    .filter((node, index, list) => list.indexOf(node) === index)
    .map((node) => ({
      node,
      accepted:
        node.classList.contains('accepted-answer') ||
        node.getAttribute('itemprop') === 'acceptedAnswer'
    }))
  // The accepted answer reads first; the rest stay in the site's order.
  answers.sort((a, b) => Number(b.accepted) - Number(a.accepted))
  const comments: GuestComment[] = remarksOn(question, 0)
  for (const { node, accepted } of answers) {
    comments.push({
      row: node,
      body: node.querySelector('.js-post-body, .s-prose'),
      ...ownerOf(node),
      depth: 0,
      score: scoreOf(node),
      accepted
    })
    comments.push(...remarksOn(node, 1))
  }
  const asker = ownerOf(question)
  return {
    site:
      doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ??
      'Stack Overflow',
    title: kit.line(doc.querySelector('#question-header h1, h1[itemprop="name"]')) || doc.title,
    author: asker.author,
    age: asker.age,
    time: asker.time,
    score: scoreOf(question),
    head: question,
    body: questionBody,
    comments
  }
}

/** Discourse forums: the first post is the topic, the rest are replies (flat, as the site shows). */
export function readDiscourse(doc: Document, kit: ReadingKit): GuestThread | null {
  const posts = Array.from(doc.querySelectorAll('.topic-post')).filter((node) =>
    node.querySelector('.cooked')
  )
  const [first, ...rest] = posts
  if (!first) {
    return null
  }
  const read = (node: Element): GuestComment => {
    const when = node.querySelector('.post-date .relative-date, .relative-date, .post-date')
    return {
      row: node,
      body: node.querySelector('.cooked'),
      author: kit.line(
        node.querySelector('.names .first a, .names .username a, .names a, .username')
      ),
      age: kit.line(when),
      time: when?.getAttribute('title') ?? '',
      depth: 0
    }
  }
  const post = read(first)
  return {
    site: doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ?? '',
    title: kit.line(doc.querySelector('#topic-title .fancy-title, .fancy-title')) || doc.title,
    author: post.author,
    age: post.age,
    time: post.time,
    head: first,
    body: post.body,
    comments: rest.map(read)
  }
}
