// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { socialScript } from '../social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from '../social-types'

// Small made-up pages in the shape of X's two web apps.
const options = (patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS, caughtUp: false },
  showFolded: false,
  words: {
    ad: 'Sponsored',
    suggested: 'Suggested',
    reels: 'Reels',
    open: 'Open',
    threadLine: '{{count}}-post thread',
    readThread: 'Read as one article',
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
    newSince: '{{count}} new since {{time}}',
    paidReply: 'Paid-boost reply',
    shortReply: 'Short reply',
    muted: 'Muted: {{entry}}'
  },
  x: EMPTY_X_DATA,
  ...patch
})

function run(script: string): unknown {
  return new Function(`return ${script}`)()
}

function open(html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, 'https://x.com/home')
  }
  for (const name of ['__forcaXTab', '__forcaXTabPress', '__forcaXUserSorted']) {
    Reflect.set(window, name, undefined)
  }
  Reflect.set(window, '__forcaSocialHomeDone', true)
  document.body.innerHTML = html
}

const NEW_TABS = `<div role="tablist"><button role="tab" data-pinned-timeline="for-you" aria-selected="false">For you</button><button role="tab" data-pinned-timeline="following" aria-selected="true">Following</button></div><main><ul><li data-index="0">post</li></ul></main>`
const OLD_TABS = `<nav><div role="tablist"><div><a role="tab" aria-selected="false" href="/home">For you</a></div><div><a role="tab" aria-selected="true" href="/home">Following</a></div></div></nav><main><div data-testid="cellInnerDiv">post</div></main>`

/** X switches the selected tab, as its own code would. */
function select(index: number): void {
  document.querySelectorAll('[role="tab"]').forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index))
  })
}

afterEach(() => {
  run(socialScript(options({ off: true })))
  vi.restoreAllMocks()
})

describe('X Following that stays', () => {
  it.each([
    ['newer app', NEW_TABS],
    ['older app', OLD_TABS]
  ])('switches back to Following when X moves home to For you (%s)', (_app, html) => {
    open(html)
    const click = vi.fn()
    document.querySelectorAll('[role="tab"]')[1].addEventListener('click', click)
    run(socialScript(options()))
    select(0)
    run(socialScript(options()))
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('leaves For you when the person pressed it or used a key on the tabs', () => {
    open(NEW_TABS)
    const click = vi.fn()
    const [forYou, following] = document.querySelectorAll('[role="tab"]')
    following.addEventListener('click', click)
    run(socialScript(options()))
    forYou.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    select(0)
    run(socialScript(options()))
    expect(click).not.toHaveBeenCalled()

    select(1)
    run(socialScript(options()))
    following.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    select(0)
    run(socialScript(options()))
    expect(click).not.toHaveBeenCalled()
  })

  it('does nothing with the tool off', () => {
    open(NEW_TABS)
    const click = vi.fn()
    document.querySelectorAll('[role="tab"]')[1].addEventListener('click', click)
    const off = options({ tools: { ...SOCIAL_TOOL_DEFAULTS, followingFirst: false } })
    run(socialScript(off))
    select(0)
    run(socialScript(off))
    expect(click).not.toHaveBeenCalled()
  })
})

describe('X Following newest first', () => {
  const variables = (enableRanking: boolean): string =>
    encodeURIComponent(JSON.stringify({ count: 20, enableRanking }))
  const url = (enableRanking: boolean, name = 'HomeLatestTimeline'): string =>
    `https://x.com/i/api/graphql/abc123/${name}?variables=${variables(enableRanking)}`

  it('asks fetch and XMLHttpRequest for the newest first, and undo puts both back', () => {
    open(NEW_TABS)
    const fetch = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}')
    )
    const realFetch = window.fetch
    window.fetch = fetch
    const proto = XMLHttpRequest.prototype
    const realOpen = proto.open
    const realSend = proto.send
    const xhrOpen = vi.fn()
    const xhrSend = vi.fn()
    Reflect.set(proto, 'open', xhrOpen)
    Reflect.set(proto, 'send', xhrSend)
    try {
      run(socialScript(options()))
      void window.fetch(url(true))
      expect(fetch.mock.calls[0]?.[0]).toBe(url(false))
      void window.fetch(url(true, 'HomeTimeline'))
      expect(fetch.mock.calls[1]?.[0]).toBe(url(true, 'HomeTimeline'))
      void window.fetch('https://api.x.com/graphql/abc/HomeLatestTimelineQuery', {
        method: 'POST',
        body: JSON.stringify({ variables: { enableRanking: true } })
      })
      expect(fetch.mock.calls[2]?.[1]).toMatchObject({
        body: JSON.stringify({ variables: { enableRanking: false } })
      })

      const xhr = new XMLHttpRequest()
      xhr.open('GET', url(true))
      expect(xhrOpen.mock.calls[0]?.[1]).toBe(url(false))
      xhr.open('POST', 'https://x.com/i/api/graphql/abc/HomeLatestTimeline')
      xhr.send(JSON.stringify({ variables: { enableRanking: true } }))
      expect(xhrSend.mock.calls[0]?.[0]).toBe(
        JSON.stringify({ variables: { enableRanking: false } })
      )

      run(socialScript(options({ off: true })))
      expect(window.fetch).toBe(fetch)
      expect(proto.open).toBe(xhrOpen)
      expect(proto.send).toBe(xhrSend)
    } finally {
      window.fetch = realFetch
      Reflect.set(proto, 'open', realOpen)
      Reflect.set(proto, 'send', realSend)
    }
  })

  it('stops once the person picks a sort in X’s Following menu', () => {
    open(`${NEW_TABS}<div role="menu"><div role="menuitemradio">Popular</div></div>`)
    const fetch = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}')
    )
    const realFetch = window.fetch
    window.fetch = fetch
    try {
      run(socialScript(options()))
      document.querySelector<HTMLElement>('[role="menuitemradio"]')?.click()
      void window.fetch(url(true))
      expect(fetch.mock.calls[0]?.[0]).toBe(url(true))
    } finally {
      run(socialScript(options({ off: true })))
      window.fetch = realFetch
    }
  })
})
