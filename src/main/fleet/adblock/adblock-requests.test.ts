import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_ADBLOCK_SETTINGS,
  type AdblockSettings
} from '../../../shared/fleet/adblock/adblock-types'

const state = vi.hoisted(() => ({
  settings: null as AdblockSettings | null,
  engines: null as null | Record<
    'others' | 'all',
    { shouldBlock: (url: string) => boolean; details: () => { redirect: string | null } }
  >
}))

vi.mock('./adblock-settings-store', () => ({ readAdblockSettings: () => state.settings }))
vi.mock('./adblock-service', () => ({ adblockEngines: () => state.engines }))

const { adblockCount, decideAdblockRequest } = await import('./adblock-requests')

function engine(blocked: string[], redirect: string | null = null) {
  return { shouldBlock: (url: string) => blocked.includes(url), details: () => ({ redirect }) }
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

  it('starts a new page at zero', () => {
    decideAdblockRequest(request('https://ads.example/a.js', 'https://news.example/', 'script', 9))
    expect(adblockCount(9)).toBe(1)
    decideAdblockRequest(request('https://other.example/', 'https://news.example/', 'mainFrame', 9))
    expect(adblockCount(9)).toBe(0)
  })
})
