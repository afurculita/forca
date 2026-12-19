// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readSocialMessage, socialScript } from '../social-script'
import { SOCIAL_TOOL_DEFAULTS, type SocialOptions, type XData } from '../social-types'

// Small made-up pages in the shape of X's two web apps. The ids are 19 digits, past what a Number
// holds exactly: 1870000000000000001 and ...0000 are the same Number.
const words = {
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
}
const options = (x: Partial<XData> = {}, patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site: 'x',
  tools: { ...SOCIAL_TOOL_DEFAULTS, followingFirst: false },
  showFolded: false,
  words,
  x: { muted: [], seen: null, locale: 'en-GB', ...x },
  ...patch
})

function run(script: string): unknown {
  return new Function(`return ${script}`)()
}

function go(url: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
}

function open(html: string): void {
  go('https://x.com/home')
  Reflect.set(window, '__forcaXVisit', undefined)
  Reflect.set(window, '__forcaSocialHomeDone', undefined)
  document.body.innerHTML = html
}

const ID = (n: number): string => `18700000000000000${String(n).padStart(2, '0')}`

// The older app: data-testid marks, tabs in a nav.
const oldPost = (id: string, repost = false): string =>
  `<div data-testid="cellInnerDiv"><div><article data-testid="tweet">${repost ? '<div data-testid="socialContext">ana reposted</div>' : ''}<a href="/ana/status/${id}"><time>1h</time></a><div data-testid="tweetText">Post ${id}</div></article></div></div>`
const OLD_TABS = `<nav><div role="tablist"><div><a role="tab" aria-selected="false" href="/home">For you</a></div><div><a role="tab" aria-selected="true" href="/home">Following</a></div></div></nav>`

// The newer app ("xweb"): data-pinned-timeline tabs, li[data-index] rows, the path in data-href.
const newPost = (index: number, id: string, repost = false): string =>
  `<li data-index="${index}"><div data-href="/ana/status/${id}"><article>${repost ? '<div><svg data-icon="icon-repost-fill"></svg> ana reposted</div>' : ''}<article>Post ${id}</article></article></div></li>`
const NEW_TABS = `<div role="tablist"><button role="tab" data-pinned-timeline="for-you" aria-selected="false">For you</button><button role="tab" data-pinned-timeline="following" aria-selected="true" data-state="active">Following</button></div>`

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
  run(socialScript(options({}, { off: true })))
  vi.restoreAllMocks()
})

// This part's messages only (the engine also reports its folded count).
const sent = (): unknown[] =>
  messages
    .map((line) => readSocialMessage(line))
    .filter((message) => message?.type === 'seen' || message?.type === 'visit')
const visitId = (): string => {
  for (const message of sent()) {
    if (
      typeof message === 'object' &&
      message !== null &&
      Reflect.get(message, 'type') === 'visit'
    ) {
      return String(Reflect.get(message, 'visit'))
    }
  }
  return ''
}
const dotted = (): string[] =>
  [...document.querySelectorAll('[data-forca-x-new]')].map(
    (el) => /Post \d+/.exec(el.textContent ?? '')?.[0] ?? ''
  )
const lineRow = (): string =>
  document.querySelector('[data-forca-s-line="caught-up"]')?.parentElement?.textContent ?? ''

describe('X caught-up line', () => {
  it('starts a visit, reports the newest post, and marks only once Forca answers for this visit', () => {
    open(
      `${OLD_TABS}<main>${[ID(9), ID(8), ID(5), ID(4)].map((id) => oldPost(id)).join('')}</main>`
    )
    run(socialScript(options({ seen: { id: ID(5), at: 0 } })))
    const visit = visitId()
    expect(visit).toMatch(/^[a-z0-9-]+$/)
    expect(sent()).toContainEqual({ type: 'seen', id: ID(9), at: expect.any(Number) })
    // The mark Forca had was for another visit: nothing is marked yet.
    expect(dotted()).toEqual([])

    const at = new Date(2026, 11, 18, 18, 40).getTime()
    run(socialScript(options({ seen: { id: ID(5), at }, seenVisit: visit })))
    expect(dotted()).toEqual([`Post ${ID(9)}`, `Post ${ID(8)}`])
    const line = document.querySelector('[data-forca-s-line="caught-up"]')
    expect(line?.textContent).toMatch(/^You’re caught up · seen at \S/)
    expect(line?.textContent).toContain('40')
    expect(lineRow()).toContain(`Post ${ID(5)}`)

    // Another tab's visit moves Forca's mark: this visit keeps its own.
    run(socialScript(options({ seen: { id: ID(9), at }, seenVisit: 'other-visit' })))
    expect(dotted()).toEqual([`Post ${ID(9)}`, `Post ${ID(8)}`])
    expect(lineRow()).toContain(`Post ${ID(5)}`)
    // No second visit message for the same stay on home.
    expect(sent().filter((m) => JSON.stringify(m).includes('"visit"'))).toHaveLength(1)
  })

  it('in the newer app, skips reposts (their id is the old original) and keeps the line steady', () => {
    open(
      `${NEW_TABS}<main><ul>${newPost(0, ID(12))}${newPost(1, ID(1), true)}${newPost(2, ID(10))}${newPost(3, ID(7))}</ul></main>`
    )
    run(socialScript(options()))
    const visit = visitId()
    run(
      socialScript(
        options({
          seen: { id: ID(10), at: new Date(2026, 11, 18, 9, 0).getTime() },
          seenVisit: visit
        })
      )
    )
    expect(dotted()).toEqual([`Post ${ID(12)}`])
    expect(lineRow()).toContain(`Post ${ID(10)}`)
    expect(document.querySelector('[data-forca-s-line="caught-up"]')?.parentElement?.tagName).toBe(
      'LI'
    )
    // The rows above scroll away: the line stays over the same post, not the new top one.
    document.querySelector('li[data-index="0"]')?.remove()
    document.querySelector('li[data-index="1"]')?.remove()
    run(
      socialScript(
        options({
          seen: { id: ID(10), at: new Date(2026, 11, 18, 9, 0).getTime() },
          seenVisit: visit
        })
      )
    )
    expect(lineRow()).toContain(`Post ${ID(10)}`)
    expect(document.querySelectorAll('[data-forca-s-line="caught-up"]')).toHaveLength(1)
  })

  it('begins a new visit after leaving home, not before; never on For you', () => {
    open(`${NEW_TABS}<main><ul>${newPost(0, ID(3))}</ul></main>`)
    run(socialScript(options()))
    const first = visitId()
    run(socialScript(options()))
    expect(sent().filter((m) => JSON.stringify(m).includes('"visit"'))).toHaveLength(1)
    go('https://x.com/notifications')
    run(socialScript(options()))
    go('https://x.com/home')
    messages = []
    run(socialScript(options()))
    expect(visitId()).not.toBe('')
    expect(visitId()).not.toBe(first)

    open(
      `${NEW_TABS.replace('aria-selected="true" data-state="active"', 'aria-selected="false"').replace('for-you" aria-selected="false"', 'for-you" aria-selected="true"')}<main><ul>${newPost(0, ID(3))}</ul></main>`
    )
    messages = []
    run(socialScript(options()))
    expect(sent()).toEqual([])
  })

  it('does nothing when the tool is off, and undo takes its marks away', () => {
    open(`${OLD_TABS}<main>${oldPost(ID(9))}${oldPost(ID(5))}</main>`)
    run(socialScript(options({}, { tools: { ...SOCIAL_TOOL_DEFAULTS, caughtUp: false } })))
    expect(sent()).toEqual([])
    run(socialScript(options()))
    run(socialScript(options({ seen: { id: ID(5), at: 0 }, seenVisit: visitId() })))
    expect(dotted()).toHaveLength(1)
    run(socialScript(options({}, { off: true })))
    expect(dotted()).toEqual([])
    expect(document.querySelector('[data-forca-s-line]')).toBeNull()
  })
})
