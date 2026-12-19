// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readSocialMessage, socialScript } from '../social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from '../social-types'

// Small made-up posts in both X apps' markup (FOR-458).
const options = (linksBeside = true): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS, linksBeside },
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

const PAGE = `<main>
<div data-testid="cellInnerDiv"><article data-testid="tweet"><div data-testid="tweetText">Read <a id="text" href="https://t.co/abc" target="_blank">example.com/post</a> by <a id="mention" href="/bob">@bob</a> <a id="tag" href="/hashtag/builds">#builds</a> <a id="home" href="https://x.com/i/premium_sign_up">x</a></div>
<div data-testid="card.wrapper"><a id="card" href="https://t.co/card" target="_blank"><span>example.com</span></a></div></article></div>
<ul><li data-index="0"><div data-href="/dan/status/10"><article><a id="xweb" href="https://t.co/xyz" target="_blank"><div><img src="https://pbs.twimg.com/card_img/1.jpg"></div></a></article></div></li></ul>
</main><aside><a id="side" href="https://t.co/side">side</a></aside>`

let messages: string[] = []
beforeEach(() => {
  messages = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    if (typeof line === 'string') {
      messages.push(line)
    }
  })
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, 'https://x.com/dan/status/10')
  }
  document.body.innerHTML = PAGE
})
afterEach(() => {
  run(socialScript({ ...options(), off: true }))
  vi.restoreAllMocks()
})

/** Clicks a link; true when Forca took the click (X's own handling was stopped). */
function click(id: string, init: MouseEventInit = {}): boolean {
  let reachedX = false
  const x = (event: Event): void => {
    reachedX = true
    // Stand-in for X and the browser: keep the test page where it is.
    event.preventDefault()
  }
  document.body.addEventListener('click', x)
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
  document.getElementById(id)?.dispatchEvent(event)
  document.body.removeEventListener('click', x)
  return !reachedX
}
const besides = (): unknown[] =>
  messages.map(readSocialMessage).filter((message) => message?.type === 'beside')

describe('X links beside', () => {
  it('opens outside links in posts beside, in both apps', () => {
    run(socialScript(options()))
    expect(click('text')).toBe(true)
    expect(click('card')).toBe(true)
    expect(click('xweb')).toBe(true)
    expect(besides()).toEqual([
      { type: 'beside', url: 'https://t.co/abc' },
      { type: 'beside', url: 'https://t.co/card' },
      { type: 'beside', url: 'https://t.co/xyz' }
    ])
  })

  it('leaves X links, mentions, topics, links outside posts and modified clicks to X', () => {
    run(socialScript(options()))
    expect(click('mention')).toBe(false)
    expect(click('tag')).toBe(false)
    expect(click('home')).toBe(false)
    expect(click('side')).toBe(false)
    expect(click('text', { metaKey: true })).toBe(false)
    expect(click('text', { shiftKey: true })).toBe(false)
    expect(click('text', { button: 1 })).toBe(false)
    expect(besides()).toEqual([])
  })

  it('does nothing when the tool is off', () => {
    run(socialScript(options(false)))
    expect(click('text')).toBe(false)
    expect(besides()).toEqual([])
  })
})
