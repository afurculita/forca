// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteRecipeIdFor } from '../../../../../../../shared/fleet/site-themes/site-theme-table'
import {
  GMAIL_TRACKERS,
  gmailProxiedTracker
} from '../../../../../../../shared/fleet/gmail/gmail-trackers'
import { readSocialMessage, socialScript } from '../social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from '../social-types'

// Small pages shaped like Gmail's markup on 2026-12-19 (made-up content).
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
  site: 'gmail',
  tools: { ...SOCIAL_TOOL_DEFAULTS },
  showFolded: false,
  words,
  x: EMPTY_X_DATA,
  gmail: { focus: false, trackers: GMAIL_TRACKERS },
  ...patch
})

const logs: string[] = []
function run(opts: SocialOptions): void {
  new Function(`return ${socialScript(opts)}`)()
}

function open(hash: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, `https://mail.google.com/mail/u/0/${hash}`)
  }
  for (const name of ['__forcaGmailUnread', '__forcaGmailInboxShown']) {
    Reflect.set(window, name, undefined)
  }
  document.body.innerHTML = html
}

const NAV = `<div class="aqk"><div role="navigation" class="aeN"><div class="aim"><a class="J-Ke n0" href="https://mail.google.com/mail/u/0/#inbox">Inbox</a><div class="bsU">12</div></div></div></div>`
const LIST = `${NAV}<div role="main"><table class="F"><tbody>
<tr class="zA"><td><span>Ana</span></td><td><span>Slides</span></td></tr>
<tr class="zA"><td><span>Shop</span><span>Ad</span></td><td><span>Winter sale</span></td></tr>
</tbody></table></div>`
const PROXY = 'https://ci3.googleusercontent.com/meips/ADKq_abc=s0-d-e1-ft#'
const MAIL = `${NAV}<div role="main"><div class="adn"><div class="a3s">
<p>Here is the <a href="https://example.com/report">report</a>.</p>
<img src="${PROXY}https://news.us1.list-manage.com/track/open.php?u=1&id=2" width="1" height="1">
<img src="${PROXY}https://cdn.example.com/pixel-free.gif" width="1" height="1">
<img src="${PROXY}https://cdn.example.com/photo.jpg" width="600" height="300">
</div></div></div>`

afterEach(() => {
  logs.length = 0
  vi.restoreAllMocks()
})

describe('Gmail', () => {
  it('is its own site', () => {
    expect(siteRecipeIdFor('mail.google.com')).toBe('gmail')
  })

  it('blocks read receipts and says who tried', () => {
    open('#inbox/FMfcgz', MAIL)
    run(options())
    const imgs = Array.from(document.querySelectorAll('.a3s img'))
    expect(imgs.map((img) => img.getAttribute('data-forca-g-tracker'))).toEqual([
      'Mailchimp',
      '',
      null
    ])
    expect(imgs[0].getAttribute('src')).toMatch(/^data:image\/gif/)
    expect(imgs[2].getAttribute('src')).toContain('photo.jpg')
    expect(document.querySelector('[data-forca-s-line="tracker"]')?.textContent).toBe(
      '🛡 Read receipt blocked · Mailchimp'
    )
  })

  it('names the tracker behind a Gmail proxy address, for the request hook', () => {
    expect(gmailProxiedTracker(`${PROXY}https://mandrillapp.com/track/open.php?u=1`)).toBe(
      'Mailchimp'
    )
    expect(gmailProxiedTracker(`${PROXY}https://cdn.example.com/photo.jpg`)).toBeNull()
    expect(
      gmailProxiedTracker('https://evil.example/x#https://mandrillapp.com/track/open.php')
    ).toBeNull()
  })

  it('names a pixel whose real address comes after it lands', async () => {
    open(
      '#inbox/FMfcgz',
      `${NAV}<div role="main"><div class="adn"><div class="a3s"><p>Hi</p></div></div></div>`
    )
    run(options())
    const img = document.createElement('img')
    img.setAttribute('width', '1')
    img.setAttribute('height', '1')
    document.querySelector('.a3s')?.append(img)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(img.getAttribute('data-forca-g-tracker')).toBe('')
    img.setAttribute('src', `${PROXY}https://mandrillapp.com/track/open.php?u=1`)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(img.getAttribute('data-forca-g-tracker')).toBe('Mailchimp')
    expect(img.getAttribute('src')).toMatch(/^data:image\/gif/)
  })

  it('leaves pictures alone with the switch off', () => {
    open('#inbox/FMfcgz', MAIL)
    run(options({ tools: { ...SOCIAL_TOOL_DEFAULTS, trackers: false } }))
    expect(document.querySelectorAll('[data-forca-g-tracker]')).toHaveLength(0)
  })

  it('sends the inbox count, and 0 with the switch off', () => {
    open('#inbox', LIST)
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    run(options())
    expect(logs.map((line) => readSocialMessage(line))).toContainEqual({
      type: 'unread',
      count: 12
    })
    logs.length = 0
    run(options({ tools: { ...SOCIAL_TOOL_DEFAULTS, unreadCount: false } }))
    expect(logs.map((line) => readSocialMessage(line))).toContainEqual({ type: 'unread', count: 0 })
  })

  it('folds an ad row', () => {
    open('#category/promotions', LIST)
    run(options())
    const rows = document.querySelectorAll('tr.zA')
    expect(rows[0].hasAttribute('data-forca-s-fold')).toBe(false)
    expect(rows[1].getAttribute('data-forca-s-fold')).toBe('ad')
  })

  it('opens a link in a mail beside it', () => {
    open('#inbox/FMfcgz', MAIL)
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    run(options())
    const link = document.querySelector('.a3s a')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    link?.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(logs.map((line) => readSocialMessage(line))).toContainEqual({
      type: 'beside',
      url: 'https://example.com/report'
    })
  })

  it('covers the inbox during focus time, and Show inbox lifts it', () => {
    open('#inbox', LIST)
    run(options({ gmail: { focus: true, trackers: GMAIL_TRACKERS } }))
    const main = document.querySelector('div[role="main"]')
    expect(main?.hasAttribute('data-forca-g-wait')).toBe(true)
    const show = document.querySelector('[data-forca-s-line="inbox-waits"] button')
    expect(show?.textContent).toBe('Show inbox')
    if (show instanceof HTMLElement) {
      show.click()
    }
    expect(main?.hasAttribute('data-forca-g-wait')).toBe(false)
    expect(document.querySelector('[data-forca-s-line="inbox-waits"]')).toBeNull()
  })

  it('leaves an open mail and the inbox outside focus time alone', () => {
    open('#inbox/FMfcgz', MAIL)
    run(options({ gmail: { focus: true, trackers: GMAIL_TRACKERS } }))
    expect(document.querySelector('[data-forca-g-wait]')).toBeNull()
    open('#inbox', LIST)
    run(options())
    expect(document.querySelector('[data-forca-g-wait]')).toBeNull()
  })
})
