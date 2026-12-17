// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { toReadingArticle, type ReadingArticle } from './reading-article'
import { EXTRACT_SCRIPT, READERABLE_SCRIPT, extractThread } from './reading-guest-scripts'

// Small pages that copy each site's markup (not real content).

function readPage(html: string): ReadingArticle | null {
  document.title = 'A thread'
  document.body.innerHTML = html
  return toReadingArticle(extractThread(document, window))
}

const comments = (article: ReadingArticle | null) =>
  (article?.blocks ?? []).flatMap((block) => (block.comment ? [{ ...block.comment, block }] : []))

const hnRow = (id: number, depth: number, user: string, html: string, extra = ''): string =>
  `<tr class="athing comtr ${extra}" id="${id}"><td><table border="0"><tr>
  <td class="ind" indent="${depth}"><img src="s.gif" height="1" width="${depth * 40}"></td>
  <td valign="top" class="votelinks"><a id="up_${id}" href="vote?id=${id}"><div class="votearrow"></div></a></td>
  <td class="default"><div style="margin-top:2px"><span class="comhead">
  <a href="user?id=${user}" class="hnuser">${user}</a>
  <span class="age" title="2026-12-15T11:00:00 1765796400"><a href="item?id=${id}">1 hour ago</a></span>
  <span class="navs"> | <a href="#" class="clicky">next</a> <a class="togg clicky" n="2" href="javascript:void(0)">[-]</a></span>
  </span></div><br><div class="comment"><div class="commtext c00">${html}</div>
  <div class="reply"><p><font size="1"><u><a href="reply?id=${id}">reply</a></u></font></p></div></div>
  </td></tr></table></td></tr>`

const HN_PAGE = `<center><table id="hnmain"><tr><td>
<table class="fatitem" border="0">
<tr class="athing submission" id="100"><td class="title"><span class="titleline">
<a href="https://example.com/why">Why the web got dumber</a>
<span class="sitebit comhead"> (<a href="from?site=example.com"><span class="sitestr">example.com</span></a>)</span>
</span></td></tr>
<tr><td colspan="2"></td><td class="subtext"><span class="subline">
<span class="score" id="score_100">642 points</span> by <a href="user?id=poster" class="hnuser">poster</a>
<span class="age" title="2026-12-15T10:00:00 1765792800"><a href="item?id=100">5 hours ago</a></span> |
<a href="item?id=100">5&nbsp;comments</a></span></td></tr>
</table><br>
<table border="0" class="comment-tree">
${hnRow(1, 0, 'alice', 'Stay curious.<p>One of the most useful habits is <a href="https://example.org/a" rel="nofollow">reading the source</a>.<p>&gt; quoted line from the post<p><pre><code>let x = 1\n  x += 1</code></pre>')}
${hnRow(2, 1, 'poster', 'Thanks, I agree.')}
${hnRow(3, 2, 'bob', 'Deeper reply.')}
${hnRow(4, 3, 'carol', 'Deepest reply.')}
${hnRow(5, 0, 'dave', '[dead]', 'noshow').replace('commtext c00', 'commtext cdd')}
${hnRow(6, 1, 'erin', 'A reply to a dead comment.')}
${hnRow(7, 0, 'frank', '[flagged]').replace('commtext c00', 'commtext cdd')}
</table>
<a href="item?id=100&amp;p=2" class="morelink" rel="next">More</a>
</td></tr></table></center>`

describe('Hacker News', () => {
  it('reads names from plain user links, as Hacker News writes them since it dropped hnuser', () => {
    const article = readPage(HN_PAGE.replace(/ class="hnuser"/g, ''))
    expect(article?.byline).toBe('poster')
    const found = comments(article)
    expect(found.map((comment) => comment.author)).toEqual([
      'alice',
      'poster',
      'bob',
      'carol',
      'dave',
      'erin'
    ])
    expect(found[1]?.op).toBe(true)
  })

  it('reads the post and the comment tree with depth, authors and paragraphs', () => {
    const article = readPage(HN_PAGE)
    expect(article?.title).toBe('Why the web got dumber')
    expect(article?.byline).toBe('poster')
    expect(article?.thread?.score).toBe(642)
    expect(article?.thread?.age).toBe('5 hours ago')
    expect(article?.thread?.linkUrl).toBe('https://example.com/why')
    expect(article?.thread?.moreUrl).toMatch(/item\?id=100&p=2$/)
    const found = comments(article)
    expect(found.map((comment) => [comment.author, comment.depth])).toEqual([
      ['alice', 0],
      ['poster', 1],
      ['bob', 2],
      ['carol', 3],
      ['dave', 0],
      ['erin', 1]
    ])
    expect(found[1]?.op).toBe(true)
    expect(found[0]?.op).toBe(false)
    expect(found[0]?.age).toBe('1 hour ago')
    // Paragraphs, the link, the ">" quote and the code stay apart; the reply link is not text.
    expect(found[0]?.parts.map((part) => part.kind)).toEqual(['para', 'para', 'quote', 'code'])
    expect(found[0]?.parts[0]?.text).toBe('Stay curious.')
    expect(found[0]?.parts[1]?.links).toEqual([
      { text: 'reading the source', href: 'https://example.org/a' }
    ])
    expect(found[0]?.parts[2]?.text).toBe('quoted line from the post')
    expect(found[0]?.parts[3]?.text).toBe('let x = 1\n  x += 1')
    expect(JSON.stringify(article)).not.toContain('reply?id')
    // A dead comment keeps its place for its reply; a dead leaf is dropped.
    expect(found[4]?.dead).toBe(true)
    expect(found[4]?.parts).toEqual([])
    expect(found.some((comment) => comment.author === 'frank')).toBe(false)
  })

  it('has no outside link for Ask posts and reads their text', () => {
    const page = HN_PAGE.replace('https://example.com/why', 'item?id=100').replace(
      '</table><br>',
      '<tr><td class="toptext">Ask text first.<p>Second paragraph.</td></tr></table><br>'
    )
    const article = readPage(page)
    expect(article?.thread?.linkUrl).toBe('')
    expect(article?.blocks.filter((block) => !block.comment).map((block) => block.text)).toEqual([
      'Ask text first.',
      'Second paragraph.'
    ])
  })
})

const shreddit = (depth: number, author: string, text: string, inner = ''): string =>
  `<shreddit-comment author="${author}" depth="${depth}" score="${10 - depth}" thingid="t1_${author}">
  <div slot="commentMeta"><a href="/user/${author}">${author}</a> <faceplate-timeago ts="2026-12-15T10:00:00Z"><time>2h ago</time></faceplate-timeago></div>
  <div slot="comment"><div class="md"><p>${text}</p><p>Second paragraph by ${author}.</p></div></div>
  ${inner}</shreddit-comment>`

describe('Reddit', () => {
  it('reads new Reddit comments with depth, authors, score and the OP', () => {
    const article = readPage(`<shreddit-post author="op_user" post-title="How do I keep focus?"
      score="321" content-href="https://www.reddit.com/r/test/comments/abc/how/" created-timestamp="2026-12-15T09:00:00Z">
      <div slot="text-body"><div class="md"><p>I keep losing focus.</p></div></div></shreddit-post>
      <shreddit-comment-tree>
      ${shreddit(0, 'ann', 'Try short sessions.', shreddit(1, 'op_user', 'Thanks!', shreddit(2, 'ben', 'Same here.')))}
      ${shreddit(0, 'cat', 'Walk outside.')}
      </shreddit-comment-tree>`)
    expect(article?.title).toBe('How do I keep focus?')
    expect(article?.thread?.score).toBe(321)
    expect(article?.thread?.linkUrl).toBe('')
    const found = comments(article)
    expect(found.map((comment) => [comment.author, comment.depth, comment.op])).toEqual([
      ['ann', 0, false],
      ['op_user', 1, true],
      ['ben', 2, false],
      ['cat', 0, false]
    ])
    // A comment's text is its own, not its replies'.
    expect(found[0]?.parts.map((part) => part.text)).toEqual([
      'Try short sessions.',
      'Second paragraph by ann.'
    ])
    expect(found[0]?.age).toBe('2h ago')
    expect(found[0]?.score).toBe(10)
  })

  it('reads old Reddit nested comments', () => {
    const thing = (author: string, text: string, children = ''): string =>
      `<div class="thing comment" data-author="${author}" data-fullname="t1_${author}">
      <div class="entry"><p class="tagline"><a class="author">${author}</a>
      <span class="score unvoted" title="7">7 points</span> <time datetime="2026-12-15T10:00:00Z">3 hours ago</time></p>
      <form class="usertext"><div class="usertext-body"><div class="md"><p>${text}</p></div></div></form></div>
      <div class="child"><div class="sitetable listing">${children}</div></div></div>`
    const article = readPage(`<div class="sitetable linklisting" id="siteTable">
      <div class="thing link" data-author="op" data-url="https://example.com/story" data-score="99">
      <p class="title"><a class="title" href="https://example.com/story">A story</a></p></div></div>
      <div class="commentarea"><div class="sitetable nestedlisting">
      ${thing('a1', 'Top one.', thing('op', 'Reply from OP.', thing('a3', 'Third level.')))}
      ${thing('a2', 'Top two.')}</div></div>`)
    expect(article?.thread?.linkUrl).toBe('https://example.com/story')
    expect(comments(article).map((comment) => [comment.author, comment.depth])).toEqual([
      ['a1', 0],
      ['op', 1],
      ['a3', 2],
      ['a2', 0]
    ])
    expect(comments(article)[1]?.op).toBe(true)
    expect(comments(article)[0]?.score).toBe(7)
  })
})

describe('Lobsters', () => {
  it('reads the story and nested comment subtrees', () => {
    const comment = (id: string, author: string, text: string, children = ''): string =>
      `<li class="comments_subtree"><div id="c_${id}" class="comment" data-shortid="${id}">
      <div class="voters"><div class="score">4</div></div><div class="details">
      <div class="byline"><a href="/~${author}"><img class="avatar"></a> <a href="/~${author}">${author}</a>
      <span title="2026-12-15 10:00:00">2 hours ago</span></div>
      <div class="comment_text"><p>${text}</p></div></div></div>
      <ol class="comments">${children}</ol></li>`
    const article = readPage(`<ol class="stories"><li class="story"><div class="details">
      <span class="link"><a class="u-url" href="https://example.com/rust">Rust notes</a></span>
      <div class="byline"><a href="/~poster">poster</a> <span title="2026-12-15 08:00:00">4 hours ago</span></div>
      </div><div class="voters"><div class="score">30</div></div></li></ol>
      <ol class="comments comments1">${comment('a', 'lee', 'Nice.', comment('b', 'poster', 'Thanks.'))}${comment('c', 'max', 'Hmm.')}</ol>`)
    expect(article?.title).toBe('Rust notes')
    expect(article?.thread?.linkUrl).toBe('https://example.com/rust')
    expect(comments(article).map((found) => [found.author, found.depth, found.op])).toEqual([
      ['lee', 0, false],
      ['poster', 1, true],
      ['max', 0, false]
    ])
  })
})

describe('thread pages in the guest scripts', () => {
  it('count as readable and come back as a thread from the page script', () => {
    document.title = 'HN'
    document.body.innerHTML = HN_PAGE
    // oxlint-disable-next-line no-eval -- the guest scripts are source text by design.
    const run = (source: string): unknown => (0, eval)(source)
    expect(run(READERABLE_SCRIPT)).toBe(true)
    const article = toReadingArticle(run(EXTRACT_SCRIPT))
    expect(article?.thread?.site).toBe('Hacker News')
    expect(comments(article)).toHaveLength(6)
  })

  it('fall back to Readability when no adapter matches', () => {
    document.body.innerHTML = '<div class="comment"><p>Not a known site.</p></div>'
    expect(extractThread(document, window)).toBeNull()
  })
})
