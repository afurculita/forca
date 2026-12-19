// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SITE_RECIPES } from '../site-theme-recipes'
import { socialScript } from './social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from './social-types'
import { X_CLUTTER, X_POST_TEXT } from './x-layout-css'

// Small made-up pages in the shape of X's two web apps: the older one (data-testid) and xweb.
const options = (patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS, followingFirst: false },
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
  x: EMPTY_X_DATA,
  ...patch
})

function run(patch: Partial<SocialOptions> = {}): void {
  new Function(`return ${socialScript(options(patch))}`)()
}

function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  document.body.innerHTML = html
}

const VIDEO = 'poster="https://pbs.twimg.com/ext_tw_video_thumb/1/pu/img/a.jpg"'
const GIF = 'poster="https://pbs.twimg.com/tweet_video_thumb/G1.jpg"'
const OLD_FEED = `<main><article data-testid="tweet"><div data-testid="tweetText">Clip.</div>
<div data-testid="videoPlayer"><div data-testid="videoComponent"><video id="v" ${VIDEO}></video><button id="play">Play</button></div></div></article>
<article data-testid="tweet"><div data-testid="tweetText">Loop.</div>
<div data-testid="videoPlayer"><div data-testid="videoComponent"><video id="g" ${GIF}></video></div></div></article></main>`
const NEW_FEED = `<main><ul><li data-index="0"><div data-href="/ana/status/1"><article>
<div dir="auto" class="whitespace-pre-wrap">Clip.</div>
<div><div class="rounded"><div><video id="v" ${VIDEO}></video><button id="play">Play</button></div></div></div></article></div></li>
<li data-index="1"><div data-href="/ana/status/2"><article><div dir="auto" class="whitespace-pre-wrap">Loop.</div>
<div><div><video id="g" ${GIF}></video></div></div></article></div></li></ul></main>`

const byId = (id: string): HTMLElement => {
  const el = document.getElementById(id)
  if (!el) {
    throw new Error(`no #${id}`)
  }
  return el
}
const video = (id: string): HTMLVideoElement => {
  const el = byId(id)
  if (!(el instanceof HTMLVideoElement)) {
    throw new Error(`#${id} is not a video`)
  }
  return el
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
})
afterEach(() => {
  run({ off: true })
  vi.restoreAllMocks()
})

describe.each([
  ['older app', OLD_FEED],
  ['xweb', NEW_FEED]
])('calmer video (%s)', (_name, feed) => {
  it('pauses a video that starts by itself, and leaves one the person started', async () => {
    open('https://x.com/home', feed)
    run()
    await video('v').play()
    expect(video('v').paused).toBe(true)
    byId('play').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await video('v').play()
    expect(video('v').paused).toBe(false)
    // X pauses and plays it again on scroll: it stays the person's.
    video('v').pause()
    await video('v').play()
    expect(video('v').paused).toBe(false)
  })

  it('plays a GIF only while the pointer is over it', async () => {
    open('https://x.com/home', feed)
    run()
    await video('g').play()
    expect(video('g').paused).toBe(true)
    video('g').dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(video('g').paused).toBe(false)
    video('g').dispatchEvent(
      new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body })
    )
    expect(video('g').paused).toBe(true)
  })

  it('leaves videos alone when the tool is off', async () => {
    open('https://x.com/home', feed)
    run({ tools: { ...SOCIAL_TOOL_DEFAULTS, followingFirst: false, media: false } })
    await video('v').play()
    expect(video('v').paused).toBe(false)
  })
})

describe('full-size pictures in X’s photo viewer', () => {
  const large = 'https://pbs.twimg.com/media/AbC?format=jpg&name=large'
  it('swaps the older app’s picture and its background to the original, and undo restores', () => {
    open(
      'https://x.com/ana/status/1/photo/1',
      `<div role="dialog" aria-modal="true"><div data-testid="swipe-to-dismiss"><div><div id="bg" style="background-image: url(&quot;${large}&quot;)"></div><img id="img" src="${large}"></div></div></div>`
    )
    run()
    expect(byId('img').getAttribute('src')).toBe(
      'https://pbs.twimg.com/media/AbC?format=jpg&name=orig'
    )
    expect(byId('bg').style.backgroundImage).toContain('name=orig')
    run({ off: true })
    expect(byId('img').getAttribute('src')).toBe(large)
    expect(byId('bg').style.backgroundImage).toContain('name=large')
  })

  it('swaps xweb’s picture (older address form) and leaves the timeline’s pictures', () => {
    open(
      'https://x.com/ana/status/1/photo/2',
      `<main><img id="feed" src="${large}"></main><div data-base-ui-portal><div role="dialog" data-slot="xds-modal-surface"><img id="img" src="https://pbs.twimg.com/media/XyZ.jpg:large" srcset="https://pbs.twimg.com/media/XyZ.jpg:small 600w"></div></div>`
    )
    run()
    expect(byId('img').getAttribute('src')).toBe('https://pbs.twimg.com/media/XyZ.jpg?name=orig')
    expect(byId('img').hasAttribute('srcset')).toBe(false)
    expect(byId('feed').getAttribute('src')).toBe(large)
    run({ off: true })
    expect(byId('img').getAttribute('srcset')).toContain(':small')
  })
})

describe('X reading layout', () => {
  const x = SITE_RECIPES.x
  const look = (patch: Partial<typeof x.defaults> = {}): typeof x.defaults => ({
    ...x.defaults,
    ...patch
  })

  it('lets X set text and width, and keeps Facebook and Instagram as they are', () => {
    expect(x.supports).toMatchObject({ text: true, width: true })
    expect(SITE_RECIPES.facebook.supports).toMatchObject({ text: false, width: false })
    expect(SITE_RECIPES.instagram.supports).toMatchObject({ text: false, width: false })
    expect(SITE_RECIPES.facebook.css(SITE_RECIPES.facebook.defaults)).not.toContain('tweetText')
  })

  it('styles post text, centres one column and hides the side column only while on', () => {
    const css = x.css(look({ size: 18, font: 'serif', width: 'medium' }))
    expect(css).toContain('font-size: 18px')
    expect(css).toContain('font-family')
    expect(css).toContain('680px')
    expect(css).toContain('[data-testid="sidebarColumn"]')
    expect(css).toContain('main + aside')
    const off = x.css(look({ extras: { ...SOCIAL_TOOL_DEFAULTS, layout: false } }))
    expect(off).not.toContain('tweetText')
    expect(off).not.toContain('sidebarColumn')
  })

  it('finds post text in both apps, and not other text', () => {
    document.body.innerHTML = `<div data-testid="tweetText" id="a">old</div>
<article><div dir="auto" class="x whitespace-pre-wrap" id="b">new</div><div dir="auto" id="c">name</div></article>`
    expect([...document.querySelectorAll(X_POST_TEXT)].map((el) => el.id)).toEqual(['a', 'b'])
  })

  it('finds the nav clutter in both apps and keeps the rest of the nav', () => {
    document.body.innerHTML = `<header role="banner"><nav><a href="/home">Home</a><a id="o1" href="/i/grok">Grok</a><a id="o2" href="/i/premium_sign_up">Premium</a><a id="o3" href="/jobs">Jobs</a><a id="o4" href="/ana/communities">Communities</a><a id="o5" href="/ana/lists">Lists</a><a href="/notifications">Notifications</a></nav></header>
<div data-app-frame><div data-app-frame-nav><nav><a href="/home">Home</a><a id="n1" href="/i/grok">Grok</a><a id="n2" href="/i/verified-orgs-signup">Verified</a><a id="n3" href="/ana/lists">Lists</a><a href="/explore">Explore</a></nav></div>
<button id="n4"><svg data-icon="icon-logo-grok"></svg></button></div>`
    expect([...document.querySelectorAll(X_CLUTTER)].map((el) => el.id).sort()).toEqual(
      ['n1', 'n2', 'n3', 'n4', 'o1', 'o2', 'o3', 'o4', 'o5'].sort()
    )
  })
})
