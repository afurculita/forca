import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_ADBLOCK_SETTINGS,
  type AdblockSettings
} from '../../../shared/fleet/adblock/adblock-types'

const state = vi.hoisted(() => ({
  settings: null as AdblockSettings | null,
  engines: null as null | Record<
    'others' | 'all',
    {
      shouldBlock: (url: string) => boolean
      details: (url: string) => { redirect: string | null; rewritten_url?: string | null }
    }
  >
}))

vi.mock('./adblock-settings-store', () => ({ readAdblockSettings: () => state.settings }))
vi.mock('./adblock-service', () => ({ adblockEngines: () => state.engines }))

const { adblockCount, cleanAdblockLink, decideAdblockRequest } = await import('./adblock-requests')

/** Removes utm_source, as a removeparam rule in AdGuard's tracking list does. */
const withoutUtm = (url: string): string | null => {
  const clean = url.replace(/[?&]utm_source=[^&#]*/, '').replace(/^([^?]*)&/, '$1?')
  return clean === url ? null : clean
}

function engine(blocked: string[], redirect: string | null = null) {
  return {
    shouldBlock: (url: string) => blocked.includes(url),
    details: (url: string) => ({ redirect, rewritten_url: withoutUtm(url) })
  }
}

function request(url: string, page: string, resourceType = 'script', webContentsId = 7) {
  return {
    url,
    resourceType,
    webContentsId,
    method: 'GET',
    referrer: '',
    frame: { top: { url: page } }
  } as unknown as Electron.OnBeforeRequestListenerDetails
}

describe('decideAdblockRequest', () => {
  beforeEach(() => {
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS }
    state.engines = {
      others: engine(['https://ads.example/a.js', 'https://news.example/ad.js']),
      all: engine(['https://news.example/firstparty-ad.js'])
    }
  })

  it('blocks a listed request from another site and counts it', () => {
    expect(
      decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/'))
    ).toEqual({ cancel: true })
    expect(adblockCount(7)).toBe(1)
  })

  it('spares a site’s own requests at Standard, but not at Aggressive', () => {
    const own = request('https://news.example/ad.js', 'https://www.news.example/')
    expect(decideAdblockRequest(own)).toBeNull()
    expect(
      decideAdblockRequest(
        request('https://news.example/firstparty-ad.js', 'https://news.example/')
      )
    ).toEqual({ cancel: true })
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, level: 'aggressive' }
    expect(decideAdblockRequest(own)).toEqual({ cancel: true })
  })

  it('loads the stand-in a redirect rule gives', () => {
    state.engines = {
      others: engine(['https://ads.example/a.js'], 'data:text/javascript;base64,'),
      all: engine([])
    }
    expect(
      decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/'))
    ).toEqual({
      redirectURL: 'data:text/javascript;base64,'
    })
  })

  it('lets everything through on a site switched off, when off, and for the page itself', () => {
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, offSites: ['news.example'] }
    expect(
      decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/'))
    ).toBeNull()
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, level: 'off' }
    expect(
      decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/'))
    ).toBeNull()
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS }
    expect(
      decideAdblockRequest(
        request('https://ads.example/a.js', 'https://news.example/', 'mainFrame')
      )
    ).toBeNull()
  })

  it('stops a read receipt behind Gmail’s picture proxy, and only in Gmail', () => {
    const pixel =
      'https://ci3.googleusercontent.com/meips/ADKq_abc=s0-d-e1-ft#https://mandrillapp.com/track/open.php?u=1'
    const before = adblockCount(8)
    expect(
      decideAdblockRequest(request(pixel, 'https://mail.google.com/mail/u/0/#inbox/FM', 'image', 8))
    ).toEqual({ redirectURL: expect.stringMatching(/^data:image\/gif/) })
    expect(adblockCount(8)).toBe(before + 1)
    const photo =
      'https://ci3.googleusercontent.com/meips/ADKq_abc=s0-d-e1-ft#https://cdn.example/a.jpg'
    expect(
      decideAdblockRequest(request(photo, 'https://mail.google.com/mail/u/0/#inbox/FM', 'image', 8))
    ).toBeNull()
    expect(decideAdblockRequest(request(pixel, 'https://news.example/', 'image', 8))).toBeNull()
  })

  it('starts a new page at zero', () => {
    decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/', 'script', 9))
    expect(adblockCount(9)).toBe(1)
    decideAdblockRequest(request('https://other.example/', 'https://news.example/', 'mainFrame', 9))
    expect(adblockCount(9)).toBe(0)
  })
})

describe('cleanAdblockLink', () => {
  beforeEach(() => {
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS }
    state.engines = { others: engine([]), all: engine([]) }
  })

  it('removes tracking parameters from a link and keeps the rest', () => {
    expect(cleanAdblockLink('https://shop.example/item?utm_source=mail&id=5')).toBe(
      'https://shop.example/item?id=5'
    )
    expect(cleanAdblockLink('https://shop.example/item?id=5')).toBe(
      'https://shop.example/item?id=5'
    )
  })

  it('leaves the link alone when the switch, blocking or the site is off', () => {
    const link = 'https://shop.example/item?utm_source=mail'
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, cleanLinks: false }
    expect(cleanAdblockLink(link)).toBe(link)
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, level: 'off' }
    expect(cleanAdblockLink(link)).toBe(link)
    state.settings = { ...DEFAULT_ADBLOCK_SETTINGS, offSites: ['shop.example'] }
    expect(cleanAdblockLink(link)).toBe(link)
  })

  it('opens a page at its clean address', () => {
    const open = (url: string) => decideAdblockRequest(request(url, url, 'mainFrame'))
    expect(open('https://shop.example/item?utm_source=mail&id=5')).toEqual({
      redirectURL: 'https://shop.example/item?id=5'
    })
    expect(open('https://shop.example/item?id=5')).toBeNull()
  })
})
