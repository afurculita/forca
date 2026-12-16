// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { toReadingArticle, type ReadingArticle } from './reading-article'
import { extractThread } from './reading-guest-scripts'

// Small pages that copy each site's markup (not real content).

function readPage(html: string): ReadingArticle | null {
  document.title = 'A thread'
  document.body.innerHTML = html
  return toReadingArticle(extractThread(document, window))
}

const comments = (article: ReadingArticle | null) =>
  (article?.blocks ?? []).flatMap((block) => (block.comment ? [block.comment] : []))

describe('GitHub', () => {
  it('reads an issue: the opening post, then timeline comments', () => {
    const box = (author: string, text: string): string =>
      `<div class="timeline-comment"><div class="timeline-comment-header">
      <a class="author" href="/${author}">${author}</a> commented
      <relative-time datetime="2026-12-15T10:00:00Z">Dec 15</relative-time></div>
      <div class="comment-body markdown-body"><p>${text}</p><pre><code>npm test</code></pre></div></div>`
    const article =
      readPage(`<h1 class="gh-header-title"><bdi class="js-issue-title markdown-title">Crash on start</bdi></h1>
      <div class="js-discussion">${box('reporter', 'It crashes.')}${box('helper', 'Try this.')}${box('reporter', 'That fixed it.')}</div>`)
    expect(article?.title).toBe('Crash on start')
    expect(article?.byline).toBe('reporter')
    expect(article?.blocks.filter((block) => !block.comment).map((block) => block.kind)).toEqual([
      'para',
      'code'
    ])
    expect(comments(article).map((comment) => [comment.author, comment.op, comment.age])).toEqual([
      ['helper', false, 'Dec 15'],
      ['reporter', true, 'Dec 15']
    ])
  })
})

describe('Stack Overflow', () => {
  it('reads the question and puts the accepted answer first, with scores', () => {
    const signature = (user: string): string =>
      `<div class="post-signature"><div class="user-info"><div class="user-action-time">answered
      <span title="2026-12-15 10:00:00Z" class="relativetime">2 hours ago</span></div>
      <div class="user-details"><a href="/users/1/${user}">${user}</a></div></div></div>`
    const answer = (
      id: number,
      user: string,
      score: number,
      text: string,
      accepted = false
    ): string =>
      `<div id="answer-${id}" class="answer${accepted ? ' accepted-answer' : ''}" data-answerid="${id}" data-score="${score}">
      <div class="js-vote-count">${score}</div><div class="s-prose js-post-body"><p>${text}</p></div>${signature(user)}
      <div class="comments"><ul><li class="comment"><span class="comment-copy">Comment on ${user}.</span>
      <a class="comment-user">critic</a> <span class="comment-date"><span title="2026">1 hour ago</span></span></li></ul></div></div>`
    const article =
      readPage(`<div id="question-header"><h1><a href="/q/1">How to sort a list?</a></h1></div>
      <div id="question" class="question" data-questionid="1" data-score="12">
      <div class="s-prose js-post-body"><p>I need to sort.</p></div>
      <div class="post-signature owner"><div class="user-action-time">asked <span class="relativetime" title="2026">1 day ago</span></div>
      <div class="user-details"><a href="/users/2/asker">asker</a></div></div></div>
      <div id="answers">${answer(10, 'first', 3, 'Use a loop.')}${answer(11, 'second', 40, 'Use sort().', true)}</div>`)
    expect(article?.title).toBe('How to sort a list?')
    expect(article?.byline).toBe('asker')
    expect(article?.thread?.score).toBe(12)
    expect(
      comments(article).map((comment) => [
        comment.author,
        comment.depth,
        comment.accepted,
        comment.score
      ])
    ).toEqual([
      ['second', 0, true, 40],
      ['critic', 1, false, null],
      ['first', 0, false, 3],
      ['critic', 1, false, null]
    ])
  })
})

describe('Discourse', () => {
  it('reads the topic post and the replies', () => {
    const post = (n: number, user: string, text: string): string =>
      `<article id="post_${n}" class="topic-post"><div class="names"><span class="first username"><a href="/u/${user}">${user}</a></span></div>
      <div class="post-date"><span class="relative-date" title="Dec 15, 2026">3h</span></div>
      <div class="cooked"><p>${text}</p><blockquote><p>A quote.</p></blockquote></div></article>`
    const article = readPage(`<meta property="og:site_name" content="Example Forum">
      <div id="topic-title"><h1><a class="fancy-title">Release notes</a></h1></div>
      ${post(1, 'staff', 'We shipped it.')}${post(2, 'user1', 'Great.')}${post(3, 'staff', 'Thanks.')}`)
    expect(article?.title).toBe('Release notes')
    expect(article?.blocks.filter((block) => !block.comment).map((block) => block.kind)).toEqual([
      'para',
      'quote'
    ])
    expect(comments(article).map((comment) => [comment.author, comment.op])).toEqual([
      ['user1', false],
      ['staff', true]
    ])
    expect(comments(article)[0]?.parts.map((part) => part.kind)).toEqual(['para', 'quote'])
  })
})
