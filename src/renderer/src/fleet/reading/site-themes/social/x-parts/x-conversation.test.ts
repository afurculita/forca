// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toReadingArticle } from '../../../reading-article'
import { READERABLE_SCRIPT, extractThread } from '../../../reading-guest-scripts'
import { readSocialMessage, socialScript } from '../social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from '../social-types'

// Small made-up conversations in both X apps' markup (FOR-458).
const options = (patch: Partial<SocialOptions['tools']> = {}): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS, ...patch },
  showFolded: false,
  words: {
    ad: 'Sponsored',
    suggested: 'Suggested',
    reels: 'Reels',
    open: 'Open',
    threadLine: '{{count}}-post thread',
    readThread: 'Read as one article',
    paidReply: 'Paid-boost reply',
    shortReply: 'Short reply',
    muted: 'Muted: {{entry}}',
    caughtUp: 'You’re caught up · seen at {{time}}',
    replies: '{{count}} replies',
    oneReply: '1 reply',
    trackerBlocked: 'Read receipt blocked',
    inboxWaits: 'Your inbox waits until your Focus break',
    showInbox: 'Show inbox',
    ghOpen: 'Open in Forca',
    ghReview: 'Review in Forca',
    ghWork: 'Work on it in Forca',
    ghClone: 'Clone to Forca',
    ghOpenFile: 'Open file in Forca',
    ghEvents: '{{count}} events',
    ghOneEvent: '1 event',
    ghBots: '{{count}} bot comments',
    ghOneBot: '1 bot comment',
    newReplies: '{{count}} new',
    newSince: '{{count}} new since {{time}}'
  },
  x: EMPTY_X_DATA
})
const run = (script: string): unknown => new Function(`return ${script}`)()
function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  document.body.innerHTML = html
}

// The older app: one post per cell; a 2px line over the avatar joins a post to the one before.
const old = (who: string, id: string, text: string, line = false, extra = ''): string =>
  `<div data-testid="cellInnerDiv"><article data-testid="tweet" tabindex="${id === '10' ? -1 : 0}"><div><div><div><div><div>${line ? '<div style="width: 2px"></div>' : ''}</div></div></div></div></div><div data-testid="User-Name"><span>${who} name</span></div><a href="/${who}/status/${id}"><time datetime="2026-12-18T10:00:00Z">1h</time></a><div data-testid="tweetText" lang="en">${text}</div>${extra}</article></div>`
const OLD = `<main>
${old('eve', '9', 'How did you speed up the build?')}
${old('dan', '10', 'We cut our build time in half.', true)}
${old('bob', '20', 'Did you try remote caching?')}
${old('dan', '21', 'Yes, it is step two.', true)}
${old('bob', '22', 'Thanks, that helps a lot.', true)}
${old('cara', '30', '🔥🔥')}
${old('eve', '31', 'so true')}
${old('fay', '32', 'lol', false, '<div data-testid="tweetPhoto"><img src="https://pbs.twimg.com/media/a.jpg"></div>')}
<div data-testid="cellInnerDiv"><h2>Discover more</h2></div>
${old('gus', '40', 'Buy my course on builds.')}
</main>`

// The newer app: one li per item; a reply chain shares one li.
const post = (who: string, id: string, text: string, attrs = ''): string =>
  `<div data-href="/${who}/status/${id}" ${attrs}><article><a href="/${who}"><img alt=""></a><a href="/${who}">${who} name</a><a href="/${who}/status/${id}"><time datetime="2026-12-18T10:00:00Z">1h</time></a><div dir="auto" class="whitespace-pre-wrap">${text}</div></article></div>`
const XWEB = `<main><ul>
<li data-index="0">${post('dan', '10', 'We cut our build time in half.', 'data-navigation-stop tabindex="-1"')}</li>
<li data-index="1"><div>${post('bob', '20', 'Did you try remote caching?')}${post('dan', '21', 'Yes, it is step two.')}${post('dan', '23', 'And step three.')}<button>Show more</button></div></li>
<li data-index="2">${post('cara', '30', '😂')}</li>
<li data-index="3"><div>${post('hal', '33', 'Nice work, which tool?')}${post('ivy', '34', 'ok')}</div></li>
<li data-index="4"><div><div><h2>Discover more</h2></div>${post('gus', '40', 'Buy my course.')}</div></li>
</ul></main>`

let messages: string[] = []
beforeEach(() => {
  messages = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    if (typeof line === 'string') {
      messages.push(line)
    }
  })
})
afterEach(() => {
  run(socialScript({ ...options(), off: true }))
  vi.restoreAllMocks()
})

const replies = (): unknown[] =>
  (toReadingArticle(extractThread(document, window))?.blocks ?? []).flatMap((block) =>
    block.comment ? [[block.comment.author, block.comment.depth, block.comment.op, block.text]] : []
  )

describe('X conversation as a thread', () => {
  it('marks a status page so the 📖 shows, and only while the tool is on', () => {
    open('https://x.com/dan/status/10', OLD)
    run(socialScript(options()))
    expect(document.documentElement.getAttribute('data-forca-x-conversation')).toBe('10')
    expect(messages.map(readSocialMessage)).toContainEqual({ type: 'thread', count: 0 })
    expect(run(READERABLE_SCRIPT)).toBe(true)
    run(socialScript(options({ conversation: false })))
    expect(document.documentElement.hasAttribute('data-forca-x-conversation')).toBe(false)
    expect(extractThread(document, window)).toBeNull()
  })

  it('leaves pages that are not a post alone', () => {
    open('https://x.com/home', OLD)
    run(socialScript(options()))
    expect(document.documentElement.hasAttribute('data-forca-x-conversation')).toBe(false)
  })

  it('reads the older app: replies nested by chain, the author marked, noise left out', () => {
    open('https://x.com/dan/status/10', OLD)
    run(socialScript(options()))
    const article = toReadingArticle(extractThread(document, window))
    expect(article).toMatchObject({ title: 'We cut our build time in half.', byline: 'dan name' })
    expect(article?.blocks.map((block) => block.text).join('\n')).toContain(
      'How did you speed up the build?'
    )
    expect(replies()).toEqual([
      ['bob name', 0, false, 'Did you try remote caching?'],
      ['dan name', 1, true, 'Yes, it is step two.'],
      ['bob name', 2, false, 'Thanks, that helps a lot.'],
      ['fay name', 0, false, 'lol']
    ])
  })

  it('reads the newer app: a chain shares one item, the author going on stays level', () => {
    open('https://x.com/dan/status/10', XWEB)
    run(socialScript(options()))
    expect(toReadingArticle(extractThread(document, window))).toMatchObject({
      title: 'We cut our build time in half.',
      byline: 'dan name'
    })
    expect(replies()).toEqual([
      ['bob name', 0, false, 'Did you try remote caching?'],
      ['dan name', 1, true, 'Yes, it is step two.'],
      ['dan name', 1, true, 'And step three.'],
      ['hal name', 0, false, 'Nice work, which tool?']
    ])
  })
})
