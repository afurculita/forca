// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readSocialMessage, socialScript } from '../social-script'
import {
  EMPTY_X_DATA,
  SOCIAL_TOOL_DEFAULTS,
  type SocialKit,
  type SocialOptions
} from '../social-types'
import { nextRedditVisits, parseRedditState, redditThreadOf } from '../reddit-store'
import { redditAddress } from './reddit-address'

// Small pages shaped like Reddit's markup on 2026-12-18 (made-up content).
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
  site: 'reddit',
  tools: { ...SOCIAL_TOOL_DEFAULTS },
  showFolded: false,
  words,
  x: EMPTY_X_DATA,
  reddit: { old: false, since: null, locale: 'en-US' },
  ...patch
})

const logs: string[] = []
function run(opts: SocialOptions): void {
  new Function(`return ${socialScript(opts)}`)()
}

function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  for (const name of ['__forcaRedditAddress', '__forcaRedditVisit']) {
    Reflect.set(window, name, undefined)
  }
  document.body.innerHTML = html
}

const post = (sub: string, source: string, joined: boolean): string =>
  `<article><shreddit-post view-context="AggregateFeed" subreddit-prefixed-name="${sub}" recommendation-source="${source}">${joined ? '' : '<shreddit-join-button></shreddit-join-button>'}<a slot="title">A post in ${sub}</a></shreddit-post></article>`

const FEED = `<shreddit-feed>
${post('r/rust', 'subscribed_new_sort', true)}
<shreddit-ad-post class="promotedlink" author="shop"><a slot="title">Buy now</a></shreddit-ad-post>
${post('r/dashcams', 'users_in_geo_also_like', false)}
<faceplate-batch><in-feed-community-recommendations>Suggested communities</in-feed-community-recommendations></faceplate-batch>
</shreddit-feed>`

const reply = (id: string, created: string, depth: number, inner = ''): string =>
  `<shreddit-comment thingid="t1_${id}" depth="${depth}" created="${created}" slot="children-x-0"><details open><summary><div slot="commentMeta">user</div></summary><div><div slot="comment">Reply ${id}</div>${inner}</div></details></shreddit-comment>`
const top = (id: string, created: string, replies: string): string =>
  `<shreddit-comment thingid="t1_${id}" depth="0" created="${created}"><details open><summary><div slot="commentMeta">user</div></summary><div><div slot="comment">Top ${id}</div>${replies ? `<div class="col-span-2">${replies}</div><div class="fold-more"><a slot="more-comments-permalink">2 more replies</a></div>` : ''}</div></details></shreddit-comment>`

const THREAD = `<shreddit-post content-href="https://github.com/a/b" domain="github.com"></shreddit-post>
<shreddit-comment-tree><section>
${top('a1', '2026-12-18T10:00:00Z', reply('b1', '2026-12-18T10:30:00Z', 1, reply('c1', '2026-12-18T12:30:00Z', 2)) + reply('b2', '2026-12-18T10:40:00Z', 1))}
${top('a2', '2026-12-18T12:10:00Z', '')}
</section></shreddit-comment-tree>`

afterEach(() => {
  logs.length = 0
  vi.restoreAllMocks()
})

describe('Reddit feed', () => {
  it('folds promoted posts and posts from communities you have not joined', () => {
    open('https://www.reddit.com/', FEED)
    run(options())
    const ad = document.querySelector('shreddit-ad-post')
    expect(ad?.getAttribute('data-forca-s-fold')).toBe('ad')
    // The ad draws itself, so its line sits just before it.
    expect(ad?.hasAttribute('data-forca-s-outside')).toBe(true)
    expect(ad?.previousElementSibling?.getAttribute('data-forca-s-line')).toBe('fold')
    const articles = document.querySelectorAll('article')
    expect(articles[0].hasAttribute('data-forca-s-fold')).toBe(false)
    expect(articles[1].getAttribute('data-forca-s-fold')).toBe('suggested')
    expect(articles[1].querySelector('[data-forca-s-line] b')?.textContent).toBe('r/dashcams')
    expect(
      document.querySelector('in-feed-community-recommendations')?.getAttribute('data-forca-s-fold')
    ).toBe('suggested')
  })

  it('leaves the feed alone with the switches off', () => {
    open('https://www.reddit.com/', FEED)
    run(options({ tools: { ...SOCIAL_TOOL_DEFAULTS, hideAds: false, hideSuggested: false } }))
    expect(document.querySelectorAll('[data-forca-s-fold]')).toHaveLength(0)
  })
})

describe('Reddit thread', () => {
  it('folds each top comment’s replies into one line that opens them', () => {
    open('https://www.reddit.com/r/rust/comments/1yo3172/a_title/', THREAD)
    run(options())
    const first = document.querySelector('shreddit-comment[thingid="t1_a1"]')
    expect(first?.hasAttribute('data-forca-r-fold')).toBe(true)
    const line = first?.querySelector('[data-forca-s-line="replies"] button')
    expect(line?.textContent).toBe('▸ 3 replies')
    expect(first?.querySelectorAll('[data-forca-r-hide]')).toHaveLength(2)
    // A comment with no replies gets no line.
    const second = document.querySelector('shreddit-comment[thingid="t1_a2"]')
    expect(second?.querySelector('[data-forca-s-line]')).toBeNull()
    if (line instanceof HTMLElement) {
      line.click()
    }
    expect(first?.hasAttribute('data-forca-r-open')).toBe(true)
    expect(first?.querySelector('[data-forca-s-line="replies"]')).toBeNull()
  })

  it('shows a link to one comment as Reddit sends it', () => {
    open('https://www.reddit.com/r/rust/comments/1yo3172/comment/a1/', THREAD)
    run(options())
    expect(document.querySelector('[data-forca-r-fold]')).toBeNull()
  })

  it('marks comments new since the last visit and counts them', () => {
    open('https://www.reddit.com/r/rust/comments/1yo3172/a_title/', THREAD)
    const log = vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    run(
      options({
        reddit: { old: false, since: Date.parse('2026-12-18T12:00:00Z'), locale: 'en-US' }
      })
    )
    expect(log).toHaveBeenCalled()
    const fresh = Array.from(document.querySelectorAll('[data-forca-r-new]')).map((el) =>
      el.getAttribute('thingid')
    )
    expect(fresh).toEqual(['t1_c1', 't1_a2'])
    expect(document.querySelector('[data-forca-s-line="new-since"]')?.textContent).toMatch(
      /^2 new since /
    )
    expect(
      document.querySelector('shreddit-comment[thingid="t1_a1"] [data-forca-s-line="replies"]')
        ?.textContent
    ).toBe('▸ 3 replies · 1 new')
    expect(logs.map((line) => readSocialMessage(line))).toContainEqual({
      type: 'reddit-visit',
      thread: '1yo3172'
    })
  })

  it('j moves to the next top comment and Enter opens its replies', () => {
    open('https://www.reddit.com/r/rust/comments/1yo3172/a_title/', THREAD)
    window.scrollTo = vi.fn()
    // Everything sits below the top of the screen.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 200, 10, 10)
    )
    run(options())
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    const first = document.querySelector('shreddit-comment[thingid="t1_a1"]')
    expect(document.querySelector('[data-forca-r-focus]')).toBe(first)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(first?.hasAttribute('data-forca-r-open')).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(document.querySelector('[data-forca-r-focus]')?.getAttribute('thingid')).toBe('t1_a2')
  })

  it('o opens the post’s outside link beside the thread', () => {
    open('https://www.reddit.com/r/rust/comments/1yo3172/a_title/', THREAD)
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    run(options())
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', bubbles: true }))
    expect(logs.map((line) => readSocialMessage(line))).toContainEqual({
      type: 'beside',
      url: 'https://github.com/a/b'
    })
  })
})

describe('Reddit address', () => {
  const kitFor = (href: string, old: boolean, sent: unknown[]) => {
    const replace = vi.fn()
    const url = new URL(href)
    const win = { location: { href, hostname: url.hostname, pathname: url.pathname, replace } }
    const doc = { defaultView: win } as unknown as Document
    const kit = {
      options: options({ reddit: { old, since: null } }),
      send: (message: unknown) => sent.push(message)
    } as unknown as SocialKit
    return { doc, kit, replace }
  }

  it('drops Reddit’s translation', () => {
    const sent: unknown[] = []
    const { doc, kit, replace } = kitFor(
      'https://www.reddit.com/r/a/comments/abc/t/?tl=ro',
      false,
      sent
    )
    redditAddress(doc, kit)
    expect(replace).toHaveBeenCalledWith('https://www.reddit.com/r/a/comments/abc/t/')
  })

  it('opens old Reddit when that was the last choice, but not for galleries', () => {
    const sent: unknown[] = []
    const thread = kitFor('https://www.reddit.com/r/a/comments/abc/t/', true, sent)
    redditAddress(thread.doc, thread.kit)
    expect(thread.replace).toHaveBeenCalledWith('https://old.reddit.com/r/a/comments/abc/t/')
    const gallery = kitFor('https://www.reddit.com/gallery/abc', true, sent)
    redditAddress(gallery.doc, gallery.kit)
    expect(gallery.replace).not.toHaveBeenCalled()
  })

  it('remembers old Reddit when you go there, and leaves its sign-in wall', () => {
    const sent: unknown[] = []
    const onOld = kitFor('https://old.reddit.com/r/a/', false, sent)
    redditAddress(onOld.doc, onOld.kit)
    expect(sent).toContainEqual({ type: 'reddit-site', old: 1 })
    const wall = kitFor(
      'https://old.reddit.com/login/?reason=lor2&dest=https%3A%2F%2Fold.reddit.com%2Fr%2Frust%2F',
      true,
      sent
    )
    redditAddress(wall.doc, wall.kit)
    expect(sent).toContainEqual({ type: 'reddit-site', old: 0 })
    expect(wall.replace).toHaveBeenCalledWith('https://www.reddit.com/r/rust/')
  })
})

describe('Reddit store', () => {
  it('keeps the mark steady within a visit and moves it on the next one', () => {
    const first = nextRedditVisits({}, 'abc', 1000)
    expect(first.abc).toEqual({ prev: null, last: 1000 })
    const reload = nextRedditVisits(first, 'abc', 1000 + 60_000)
    expect(reload.abc.prev).toBeNull()
    const later = nextRedditVisits(reload, 'abc', 1000 + 3 * 3_600_000)
    expect(later.abc.prev).toBe(1000 + 60_000)
  })

  it('reads stored data defensively and finds thread ids', () => {
    expect(
      parseRedditState({ old: true, visits: { abc: { prev: 5, last: 9 }, 'bad id': {} } })
    ).toEqual({
      old: true,
      visits: { abc: { prev: 5, last: 9 } }
    })
    expect(parseRedditState('junk')).toEqual({ old: false, visits: {} })
    expect(redditThreadOf('https://old.reddit.com/r/rust/comments/1YO3172/x/')).toBe('1yo3172')
    expect(redditThreadOf('https://example.com/comments/abc/')).toBeNull()
  })

  it('reads the Reddit messages and refuses bad ones', () => {
    expect(readSocialMessage('forca-social:{"type":"reddit-site","old":1}')).toEqual({
      type: 'reddit-site',
      old: true
    })
    expect(readSocialMessage('forca-social:{"type":"reddit-site","old":"yes"}')).toBeNull()
    expect(readSocialMessage('forca-social:{"type":"reddit-visit","thread":"../x"}')).toBeNull()
  })
})
