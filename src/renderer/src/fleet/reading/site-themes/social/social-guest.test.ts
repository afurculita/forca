// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { siteRecipeIdFor } from '../../../../../../shared/fleet/site-themes/site-theme-table'
import { extractThread } from '../../reading-guest-scripts'
import { socialCss } from './social-css'
import { readSocialMessage, socialScript } from './social-script'
import {
  EMPTY_X_DATA,
  SOCIAL_TOOL_DEFAULTS,
  type SocialOptions,
  type SocialSite
} from './social-types'

// Small pages shaped like each site's markup (made-up content).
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
const options = (site: SocialSite, patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site,
  tools: { ...SOCIAL_TOOL_DEFAULTS },
  showFolded: false,
  words,
  x: EMPTY_X_DATA,
  ...patch
})

function run(script: string): unknown {
  return new Function(`return ${script}`)()
}

function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  Reflect.set(window, '__forcaSocialHomeDone', undefined)
  document.body.innerHTML = html
}

const tweet = (handle: string, id: string, text: string, extra = ''): string =>
  `<article data-testid="tweet"><div data-testid="User-Name"><span>${handle} name</span></div><a href="/${handle}/status/${id}"><time datetime="2026-12-18T10:00:00Z">1h</time></a><div data-testid="tweetText" lang="en">${text}</div>${extra}</article>`
const cell = (inner: string): string => `<div data-testid="cellInnerDiv"><div>${inner}</div></div>`

const X_HOME = `<nav><div role="tablist"><div><a role="tab" aria-selected="true" href="/home">For you</a></div><div><a role="tab" aria-selected="false" href="/home">Following</a></div></div></nav>
<main><div>
${cell(tweet('ana', '1', 'Slides are up.'))}
${cell(`<div data-testid="placementTracking">${tweet('shoes', '2', 'Buy shoes.')}</div>`)}
${cell('<h2>Who to follow</h2>')}
${cell('<div data-testid="UserCell">Bob</div>')}
${cell('<div data-testid="UserCell">Cara</div>')}
${cell('<a href="/i/connect_people">Show more</a>')}
${cell(tweet('dan', '3', 'Shipped it.'))}
</div></main>`

let messages: string[] = []
beforeEach(() => {
  messages = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    if (typeof line === 'string' && line.startsWith('forca-social:')) {
      messages.push(line)
    }
  })
})
afterEach(() => {
  run(socialScript(options('x', { off: true })))
  vi.restoreAllMocks()
})

const sent = (): unknown[] => messages.map((line) => readSocialMessage(line))
const lineTexts = (): string[] =>
  [...document.querySelectorAll('[data-forca-s-line]')].map((el) => el.textContent ?? '')

describe('X page tools', () => {
  it('folds Promoted posts and "Who to follow" to one line each, with Open', () => {
    open('https://x.com/home', X_HOME)
    run(socialScript(options('x', { tools: { ...SOCIAL_TOOL_DEFAULTS, followingFirst: false } })))
    expect(lineTexts()).toEqual(['shoes name · SponsoredOpen', 'SuggestedOpen'])
    // The heading, two people and "Show more" are one group: only the first row has a line.
    expect(document.querySelectorAll('[data-forca-s-fold="suggested"]')).toHaveLength(4)
    expect(document.querySelectorAll('[data-forca-s-joined]')).toHaveLength(3)
    expect(sent()).toEqual([{ type: 'folded', count: 5 }])
    document.querySelectorAll<HTMLButtonElement>('[data-forca-s-line] button')[1].click()
    expect(
      document.querySelectorAll('[data-forca-s-fold="suggested"][data-forca-s-open]')
    ).toHaveLength(4)
    expect(lineTexts()).toEqual(['shoes name · SponsoredOpen'])
  })

  it('leaves everything when the tools are off or the folded posts are shown', () => {
    open('https://x.com/home', X_HOME)
    run(socialScript(options('x', { showFolded: true })))
    expect(lineTexts()).toEqual([])
    run(socialScript(options('x', { off: true })))
    expect(document.querySelectorAll('[data-forca-s-fold]')).toHaveLength(0)
  })

  it('opens home on Following once per visit', () => {
    open('https://x.com/home', X_HOME)
    const following = document.querySelectorAll<HTMLElement>('[role="tab"]')[1]
    const click = vi.fn()
    following.addEventListener('click', click)
    run(socialScript(options('x')))
    expect(click).toHaveBeenCalledTimes(1)
    run(socialScript(options('x')))
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('marks a long thread by its author, puts the line on top, and the reading view reads it', () => {
    const posts = [
      'How we cut our build time in half',
      'Step one: measure.',
      'Step two: cache.',
      'Step three: ship.'
    ]
    open(
      'https://x.com/dan/status/10',
      `<main>${posts.map((text, i) => cell(tweet('dan', String(10 + i), text))).join('')}${cell(tweet('eve', '99', 'Nice, I will try this today.'))}</main>`
    )
    run(socialScript(options('x')))
    expect(document.documentElement.getAttribute('data-forca-x-thread')).toBe('4')
    expect(lineTexts()).toEqual(['4-post thread · Read as one article'])
    expect(sent()).toContainEqual({ type: 'thread', count: 4 })
    document.querySelector<HTMLButtonElement>('[data-forca-s-line="thread"] button')?.click()
    expect(sent()).toContainEqual({ type: 'read-thread' })
    const thread = extractThread(document, window)
    expect(thread).toMatchObject({ title: 'How we cut our build time in half', byline: 'dan name' })
    expect(JSON.stringify(thread)).toContain('Step three: ship.')
    expect(JSON.stringify(thread)).not.toContain('Nice, I will')
  })

  it('puts no line over a short thread', () => {
    open(
      'https://x.com/dan/status/10',
      `<main>${cell(tweet('dan', '10', 'One.'))}${cell(tweet('dan', '11', 'Two.'))}</main>`
    )
    run(socialScript(options('x')))
    expect(lineTexts()).toEqual([])
    expect(document.documentElement.hasAttribute('data-forca-x-thread')).toBe(false)
  })
})

describe('Instagram and Facebook page tools', () => {
  it('folds Instagram ads and suggested posts, and opens home on Following', () => {
    open(
      'https://www.instagram.com/',
      `<main>
<article><header><a href="/ana/"><span>ana</span></a></header><p>Holiday</p></article>
<article><header><a href="/shoes/"><span>shoes</span></a><span>Sponsored</span></header><a href="https://www.facebook.com/ads/about">x</a></article>
<article><header><a href="/cat/"><span>cat</span></a></header><span>Suggested for you</span></article>
</main>`
    )
    run(socialScript(options('instagram')))
    expect(lineTexts()).toEqual(['shoes · SponsoredOpen', 'cat · SuggestedOpen'])
    expect(window.location.search).toBe('?variant=following')
  })

  it('reads Facebook’s Sponsored label through the invisible characters between its letters', () => {
    open(
      'https://www.facebook.com/',
      `<div role="feed">
<div><h3><a>Maria</a></h3><p>Garden shed.</p></div>
<div><h3><a>Shoe Outlet</a></h3><a role="link">S⁠p͏o⁠n⁠s⁠o⁠r⁠e⁠d</a><p>Buy.</p></div>
<div><h3><a>Groups</a></h3><a href="/groups/discover">See all</a></div>
</div>`
    )
    run(socialScript(options('facebook')))
    expect(lineTexts()).toEqual(['Shoe Outlet · SponsoredOpen', 'Groups · SuggestedOpen'])
  })
})

describe('social look, messages and recipes', () => {
  it('hides counts only when asked, with a hover that shows them', () => {
    expect(socialCss('x', SOCIAL_TOOL_DEFAULTS)).not.toContain('color: transparent')
    const css = socialCss('x', { ...SOCIAL_TOOL_DEFAULTS, hideCounts: true })
    expect(css).toContain('color: transparent')
    expect(css).toContain(':hover')
  })

  it('reads only well-formed messages', () => {
    expect(readSocialMessage('forca-social:{"type":"folded","count":3}')).toEqual({
      type: 'folded',
      count: 3
    })
    expect(readSocialMessage('forca-social:{"type":"folded","count":-1}')).toBeNull()
    expect(readSocialMessage('forca-social:{"type":"read-thread"}')).toEqual({
      type: 'read-thread'
    })
    expect(readSocialMessage('forca-social:{"type":"peek"}')).toBeNull()
    expect(readSocialMessage('hello')).toBeNull()
  })

  it('matches the three sites and nothing else', () => {
    expect(siteRecipeIdFor('facebook.com')).toBe('facebook')
    expect(siteRecipeIdFor('instagram.com')).toBe('instagram')
    expect(siteRecipeIdFor('x.com')).toBe('x')
    expect(siteRecipeIdFor('twitter.com')).toBe('x')
    expect(siteRecipeIdFor('notfacebook.com')).toBeNull()
    expect(siteRecipeIdFor('box.com')).toBeNull()
  })
})
