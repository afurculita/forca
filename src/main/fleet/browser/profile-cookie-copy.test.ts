import { describe, expect, it } from 'vitest'
import type { Cookie, CookiesSetDetails, Session } from 'electron'
import {
  cookieSetDetails,
  copySessionCookies,
  groupCookieSites,
  siteOfCookieDomain
} from './profile-cookie-copy'

const NOW = 1_800_000_000

function cookie(overrides: Partial<Cookie>): Cookie {
  return {
    name: 'sid',
    value: 'v',
    domain: 'github.com',
    hostOnly: true,
    path: '/',
    secure: true,
    httpOnly: true,
    session: false,
    expirationDate: NOW + 3600,
    sameSite: 'lax',
    ...overrides
  }
}

describe('siteOfCookieDomain', () => {
  it('groups subdomains under their registrable domain', () => {
    expect(siteOfCookieDomain('.api.github.com')).toBe('github.com')
    expect(siteOfCookieDomain('www.bbc.co.uk')).toBe('bbc.co.uk')
    expect(siteOfCookieDomain('localhost')).toBe('localhost')
    expect(siteOfCookieDomain('')).toBeNull()
    expect(siteOfCookieDomain(undefined)).toBeNull()
  })
})

describe('cookieSetDetails', () => {
  it('keeps a host-only cookie host-only, on https, with every flag', () => {
    expect(cookieSetDetails(cookie({}), NOW)).toEqual({
      url: 'https://github.com/',
      name: 'sid',
      value: 'v',
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'lax',
      expirationDate: NOW + 3600
    })
  })

  it('passes the domain for a domain cookie, and uses http when not secure', () => {
    const details = cookieSetDetails(
      cookie({
        domain: '.example.com',
        hostOnly: false,
        secure: false,
        httpOnly: false,
        path: '/app',
        sameSite: 'no_restriction'
      }),
      NOW
    )
    expect(details).toMatchObject({
      url: 'http://example.com/app',
      domain: '.example.com',
      path: '/app',
      secure: false,
      httpOnly: false,
      sameSite: 'no_restriction'
    })
  })

  it('writes __Host- cookies secure, host-only and on /', () => {
    const details = cookieSetDetails(
      cookie({
        name: '__Host-session',
        domain: '.vercel.com',
        hostOnly: false,
        secure: false,
        path: '/x'
      }),
      NOW
    )
    expect(details).toMatchObject({ url: 'https://vercel.com/', path: '/', secure: true })
    expect(details).not.toHaveProperty('domain')
  })

  it('writes __Secure- cookies over https', () => {
    expect(cookieSetDetails(cookie({ name: '__Secure-id', secure: false }), NOW)?.url).toBe(
      'https://github.com/'
    )
  })

  it('skips expired cookies and keeps session cookies without an expiry', () => {
    expect(cookieSetDetails(cookie({ expirationDate: NOW - 1 }), NOW)).toBeNull()
    const sessionCookie = cookieSetDetails(
      cookie({ session: true, expirationDate: undefined }),
      NOW
    )
    expect(sessionCookie).not.toBeNull()
    expect(sessionCookie).not.toHaveProperty('expirationDate')
  })

  it('skips cookies with no domain', () => {
    expect(cookieSetDetails(cookie({ domain: undefined }), NOW)).toBeNull()
  })
})

describe('groupCookieSites', () => {
  it('counts cookies per site, most first', () => {
    expect(
      groupCookieSites([
        cookie({ domain: 'github.com' }),
        cookie({ domain: '.github.com', name: 'b' }),
        cookie({ domain: 'linear.app' })
      ])
    ).toEqual([
      { site: 'github.com', cookies: 2 },
      { site: 'linear.app', cookies: 1 }
    ])
  })
})

describe('copySessionCookies', () => {
  function fakeSession(cookies: Cookie[], refuse = new Set<string>()) {
    const written: CookiesSetDetails[] = []
    const fake = {
      cookies: {
        get: async () => cookies,
        set: async (details: CookiesSetDetails) => {
          if (refuse.has(details.name ?? '')) {
            throw new Error('refused')
          }
          written.push(details)
        },
        flushStore: async () => {}
      }
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: copySessionCookies only uses cookies.get, cookies.set and cookies.flushStore.
    return { session: fake as unknown as Session, written }
  }

  it('copies only the chosen sites and counts what Chromium refused', async () => {
    const from = fakeSession([
      cookie({ domain: 'github.com', name: 'a' }),
      cookie({ domain: 'github.com', name: 'bad' }),
      cookie({ domain: 'github.com', name: 'old', expirationDate: NOW - 5 }),
      cookie({ domain: 'linear.app', name: 'c' })
    ])
    const to = fakeSession([], new Set(['bad']))
    const result = await copySessionCookies(from.session, to.session, new Set(['github.com']), NOW)
    expect(result).toEqual({ ok: true, copied: 1, skipped: 2, sites: 1 })
    expect(to.written.map((details) => details.name)).toEqual(['a'])
  })

  it('copies every site when no list is given', async () => {
    const from = fakeSession([cookie({ domain: 'github.com' }), cookie({ domain: 'linear.app' })])
    const to = fakeSession([])
    const result = await copySessionCookies(from.session, to.session, null, NOW)
    expect(result).toEqual({ ok: true, copied: 2, skipped: 0, sites: 2 })
  })
})
