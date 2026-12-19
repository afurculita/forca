// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { socialScript } from '../social-script'
import {
  EMPTY_X_DATA,
  SOCIAL_TOOL_DEFAULTS,
  type SocialKit,
  type SocialOptions
} from '../social-types'
import { normalizeXMuteEntry, parseXMuted, xMutedList } from '../x-muted-store'
import { xWholePost } from './x-whole-post'

// Small made-up pages in both of X's web apps: the older one (data-testid) and "xweb".
const words = {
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
}
const options = (patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS },
  showFolded: false,
  words,
  x: EMPTY_X_DATA,
  ...patch
})
const run = (o: SocialOptions): unknown => new Function(`return ${socialScript(o)}`)()

let clicks: string[] = []
function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  document.documentElement.setAttribute('lang', 'en')
  document.body.innerHTML = html
  for (const el of document.querySelectorAll('[data-click]')) {
    el.addEventListener('click', (event) => {
      event.preventDefault()
      clicks.push(el.getAttribute('data-click') ?? '')
    })
  }
}
beforeEach(() => {
  clicks = []
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
})
afterEach(() => {
  run(options({ off: true }))
  vi.restoreAllMocks()
})
const lineTexts = (): string[] =>
  [...document.querySelectorAll('[data-forca-s-line]')].map((el) => el.textContent ?? '')
const folded = (): string[] =>
  [...document.querySelectorAll('[data-forca-s-fold]')].map((el) => el.id)

// Older app.
const tweet = (
  handle: string,
  id: string,
  text: string,
  opts: { extra?: string; head?: string; focus?: boolean; lang?: string } = {}
): string =>
  `<article data-testid="tweet"${opts.focus ? ' tabindex="-1"' : ''}><div data-testid="User-Name"><a href="/${handle}"><span>${handle} name</span>${opts.head ?? ''}</a></div><a href="/${handle}/status/${id}"><time datetime="2026-12-18T10:00:00Z">1h</time></a><div data-testid="tweetText" lang="${opts.lang ?? 'en'}">${text}</div>${opts.extra ?? ''}</article>`
const cell = (id: string, inner: string): string =>
  `<div data-testid="cellInnerDiv" id="${id}"><div>${inner}</div></div>`
// Newer app ("xweb").
const xpost = (
  handle: string,
  id: string,
  text: string,
  opts: { extra?: string; head?: string; focus?: boolean } = {}
): string =>
  `<div data-href="/${handle}/status/${id}"${opts.focus ? ' data-navigation-stop="" tabindex="-1"' : ''}><article><div><a href="/${handle}"><span>${handle} name</span></a>${opts.head ?? ''}</div><div dir="auto" class="whitespace-pre-wrap">${text}</div>${opts.extra ?? ''}</article></div>`
const li = (id: string, index: number, inner: string): string =>
  `<li data-index="${index}" id="${id}">${inner}</li>`

describe('X whole post', () => {
  it('presses real Show more buttons, not links, and adds the quoted-post style', () => {
    open(
      'https://x.com/home',
      `<main>${cell('a', tweet('ana', '1', 'Long…', { extra: '<button data-testid="tweet-text-show-more-link" data-click="old-button">Show more</button>' }))}
${cell('b', tweet('bob', '2', 'Long…', { extra: '<a href="/bob/status/2" data-testid="tweet-text-show-more-link" data-click="old-link">Show more</a>' }))}
<ul>${li('c', 0, xpost('cara', '3', 'Long…', { extra: '' }).replace('class="whitespace-pre-wrap">Long…</div>', 'class="whitespace-pre-wrap line-clamp-6">Long…</div><button data-click="xweb-button">Show more</button>'))}</ul></main>`
    )
    run(options())
    expect(clicks).toEqual(['old-button', 'xweb-button'])
    expect(document.querySelector('style[data-forca-x-whole-post]')).not.toBeNull()
    run(options({ off: true }))
    expect(document.querySelector('style[data-forca-x-whole-post]')).toBeNull()
  })

  it('switches X’s translation to the original, never presses Translate', () => {
    open(
      'https://x.com/home',
      `<main>${cell('a', tweet('ana', '1', 'Hello there', { extra: '<div><span>Übersetzt</span><button data-click="original-de-ui">Original anzeigen</button></div>' }))}
${cell('b', tweet('bob', '2', 'こんにちは', { lang: 'ja', extra: '<div><button data-click="translate">Translate post</button></div>' }))}
<ul>${li('c', 0, xpost('cara', '3', 'Bonjour', { extra: '<div><button data-click="xweb-original">Show original</button></div>' }))}</ul></main>`
    )
    run(options())
    expect(clicks).toEqual(['original-de-ui', 'xweb-original'])
  })

  it('switches a post to its original only once across page changes', () => {
    open(
      'https://x.com/home',
      cell(
        'a',
        tweet('ana', '1', 'Hello', {
          extra: '<div><button data-click="o">Show original</button></div>'
        })
      )
    )
    // The engine runs each part again on every page change, with the same kit.
    const done = new Set<string>()
    const kit: SocialKit = {
      options: options(),
      send: () => undefined,
      mark: (el, name, value = '') => el.setAttribute(name, value),
      line: () => document.createElement('div'),
      fold: () => undefined,
      listen: () => undefined,
      once: (key, setup) => {
        if (!done.has(key)) {
          done.add(key)
          setup()
        }
      },
      onUndo: () => undefined
    }
    xWholePost(document, kit)
    xWholePost(document, kit)
    expect(clicks).toEqual(['o'])
    Reflect.deleteProperty(window, '__forcaXOriginal')
    document.querySelector('style[data-forca-x-whole-post]')?.remove()
  })

  it('does nothing when switched off', () => {
    open(
      'https://x.com/home',
      `<main>${cell('a', tweet('ana', '1', 'Long…', { extra: '<button data-testid="tweet-text-show-more-link" data-click="old-button">Show more</button>' }))}</main>`
    )
    run(options({ tools: { ...SOCIAL_TOOL_DEFAULTS, wholePost: false } }))
    expect(clicks).toEqual([])
  })
})

const PAID_OLD = '<svg data-testid="icon-verified"><path d=""></path></svg>'
const GOLD_OLD =
  '<svg data-testid="icon-verified"><defs><linearGradient></linearGradient></defs></svg>'
const PHOTO = '<div data-testid="tweetPhoto"><img src="https://pbs.twimg.com/media/x.jpg"></div>'

describe('X quiet replies', () => {
  it('folds paid-boost and short replies on a post page (older app)', () => {
    open(
      'https://x.com/ana/status/1',
      `<main><div>${cell('focus', tweet('ana', '1', 'Big news today', { focus: true }))}
${cell('paid', tweet('bob', '2', 'This is a long and thoughtful reply about it', { head: PAID_OLD }))}
${cell('emoji', tweet('cara', '3', '<img alt="🔥" src="https://abs-0.twimg.com/emoji/v2/svg/1f525.svg">'))}
${cell('long', tweet('dan', '4', 'I disagree, and here is why this matters'))}
${cell('own', tweet('ana', '5', 'ok'))}
${cell('gold', tweet('shop', '6', 'We agree with this point entirely', { head: GOLD_OLD }))}
${cell('photo', tweet('eve', '7', 'lol', { extra: PHOTO }))}
${cell('two', tweet('fay', '8', '@ana so true'))}</div></main>`
    )
    run(options())
    expect(folded()).toEqual(['paid', 'emoji', 'two'])
    // Paid and emoji are side by side, so they share one line.
    expect(lineTexts()).toEqual(['bob name · Paid-boost replyOpen', 'fay name · Short replyOpen'])
  })

  it('folds the newer app’s Premium replies, never the post or its author', () => {
    open(
      'https://x.com/ana/status/1',
      `<main><ul>${li('focus', 0, xpost('ana', '1', 'ok', { focus: true }))}
${li('paid', 1, xpost('bob', '2', 'A long reply with real words in it', { head: '<svg><use href="#icon-verified-premium-color"></use></svg>' }))}
${li('biz', 2, xpost('shop', '3', 'A long reply with real words in it', { head: '<svg><use href="#icon-verified-business-color"></use></svg>' }))}
${li('short', 3, xpost('cara', '4', 'nice one'))}
${li('group', 4, xpost('dan', '5', 'yes') + xpost('ana', '6', 'thanks'))}</ul></main>`
    )
    run(options())
    expect(folded()).toEqual(['paid', 'short'])
  })

  it('leaves timelines and switched-off pages alone', () => {
    open('https://x.com/home', `<main>${cell('a', tweet('bob', '2', 'ok'))}</main>`)
    run(options())
    expect(folded()).toEqual([])
    open(
      'https://x.com/ana/status/1',
      `<main>${cell('focus', tweet('ana', '1', 'Hi', { focus: true }))}${cell('b', tweet('bob', '2', 'ok'))}</main>`
    )
    run(options({ tools: { ...SOCIAL_TOOL_DEFAULTS, quietReplies: false } }))
    expect(folded()).toEqual([])
  })
})

describe('X mute words', () => {
  const muted = ['rust', '#ai', '@bob']
  it('folds whole-word matches, #topics and reposts by a muted person', () => {
    open(
      'https://x.com/home',
      `<main>${cell('word', tweet('ana', '1', 'I love RUST, really.'))}
${cell('part', tweet('cara', '2', 'A trusty old bike'))}
${cell('topic', tweet('dan', '3', 'Big <a href="/hashtag/AI">#AI</a> news'))}
${cell('repost', tweet('eve', '4', 'Hello', { extra: '<a href="/bob"><span data-testid="socialContext">Bob reposted</span></a>' }))}
${cell('quote', tweet('fay', '5', 'Look', { extra: '<div role="link"><div data-testid="tweetText">rust is fun</div></div>' }))}
<ul>${li('xweb', 0, `<div data-href="/gus/status/6"><article><div><svg data-icon="icon-repost-fill"></svg><a href="/bob">Bob</a></div><div><a href="/gus"><span>gus name</span></a><div dir="auto" class="whitespace-pre-wrap">Plain</div></div></article></div>`)}
${li('xweb-own', 1, xpost('bob', '7', 'My own post'))}</ul></main>`
    )
    run(options({ x: { ...EMPTY_X_DATA, muted } }))
    expect(folded()).toEqual(['word', 'topic', 'repost', 'quote', 'xweb'])
    expect(lineTexts()[0]).toBe('ana name · Muted: rustOpen')
  })

  it('never folds the post whose page this is', () => {
    open(
      'https://x.com/ana/status/1',
      `<main>${cell('focus', tweet('ana', '1', 'rust', { focus: true }))}${cell('b', tweet('bob', '2', 'a long reply on rust and more'))}</main>`
    )
    run(options({ x: { ...EMPTY_X_DATA, muted } }))
    expect(folded()).toEqual(['b'])
  })
})

describe('X mute list store', () => {
  it('keeps words, #topics and @handles, lower case', () => {
    expect(normalizeXMuteEntry('  Rust  Lang ')).toBe('rust lang')
    expect(normalizeXMuteEntry('#AI')).toBe('#ai')
    expect(normalizeXMuteEntry('@Bob_1')).toBe('@bob_1')
    expect(normalizeXMuteEntry('@not a handle')).toBeNull()
    expect(normalizeXMuteEntry('   ')).toBeNull()
    expect(parseXMuted({ words: { b: 2, a: 1, 'Bad ': 3, c: 'x' } })).toEqual({
      words: { b: 2, a: 1 }
    })
    expect(xMutedList({ b: 2, a: 1 })).toEqual(['a', 'b'])
  })
})
