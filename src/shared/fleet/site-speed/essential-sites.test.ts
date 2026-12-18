import { describe, expect, it } from 'vitest'
import {
  PRECONNECT_REPEAT_MS,
  essentialSiteFor,
  planPreconnect,
  sameOrigin
} from './essential-sites'

describe('essentialSiteFor', () => {
  it('matches a site and its subdomains', () => {
    expect(essentialSiteFor('https://en.wikipedia.org/wiki/Web_browser')?.key).toBe('wikipedia')
    expect(essentialSiteFor('https://m.youtube.com/watch?v=1')?.key).toBe('youtube')
    expect(essentialSiteFor('https://twitter.com/home')?.key).toBe('x')
  })

  it('tells Gmail from Google Search', () => {
    expect(essentialSiteFor('https://mail.google.com/mail/u/0/')?.key).toBe('gmail')
    expect(essentialSiteFor('https://www.google.com/search?q=x')?.key).toBe('google')
  })

  it('does not match a look-alike host or a non-web address', () => {
    expect(essentialSiteFor('https://notgithub.com/')).toBeNull()
    expect(essentialSiteFor('file:///Users/x/github.com')).toBeNull()
    expect(essentialSiteFor('not a url')).toBeNull()
  })
})

describe('planPreconnect', () => {
  it("opens the page's origin first, then its site's asset hosts", () => {
    const origins = planPreconnect('https://github.com/electron/electron', new Map(), 0)
    expect(origins).toEqual([
      'https://github.com',
      'https://github.githubassets.com',
      'https://avatars.githubusercontent.com'
    ])
  })

  it('opens only the origin for a site that is not on the list', () => {
    expect(planPreconnect('https://example.com/a?b=1', new Map(), 0)).toEqual([
      'https://example.com'
    ])
  })

  it('does not open an origin again until the last connection would have closed', () => {
    const opened = new Map<string, number>()
    expect(planPreconnect('https://example.com/', opened, 1000)).toHaveLength(1)
    expect(planPreconnect('https://example.com/other', opened, 2000)).toEqual([])
    expect(planPreconnect('https://example.com/', opened, 1000 + PRECONNECT_REPEAT_MS)).toEqual([
      'https://example.com'
    ])
  })

  it('shares hosts across sites without opening them twice', () => {
    const opened = new Map<string, number>()
    planPreconnect('https://www.google.com/search?q=a', opened, 0)
    expect(planPreconnect('https://mail.google.com/mail/', opened, 10)).toEqual([
      'https://mail.google.com',
      'https://accounts.google.com'
    ])
  })

  it('never opens addresses on this machine, the local network or an IP address', () => {
    for (const url of [
      'http://localhost:3000/',
      'http://app.localhost/',
      'http://printer.local/',
      'https://fleet-orca.tailfdcb79.ts.net/',
      'http://192.168.1.10/',
      'http://[::1]:8080/',
      'http://intranet/',
      'about:blank',
      'chrome://settings'
    ]) {
      expect(planPreconnect(url, new Map(), 0)).toEqual([])
    }
  })

  it('forgets old entries once the list grows long', () => {
    const opened = new Map<string, number>()
    for (let i = 0; i < 250; i++) {
      opened.set(`https://old${i}.example`, 0)
    }
    planPreconnect('https://new.example/', opened, PRECONNECT_REPEAT_MS + 1)
    expect(opened.size).toBe(1)
  })
})

describe('sameOrigin', () => {
  it('compares scheme, host and port', () => {
    expect(sameOrigin('https://github.com/a', 'https://github.com/b')).toBe(true)
    expect(sameOrigin('https://github.com/a', 'https://gist.github.com/b')).toBe(false)
    expect(sameOrigin('https://github.com/', 'about:blank')).toBe(false)
  })
})
