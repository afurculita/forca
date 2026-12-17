import { describe, expect, it } from 'vitest'
import {
  adblockListViews,
  adblockOffSiteFor,
  adblockRequestType,
  chooseAdblockSources,
  DEFAULT_ADBLOCK_SETTINGS,
  parseAdblockSettings,
  type AdblockCatalogEntry
} from './adblock-types'

const catalog: AdblockCatalogEntry[] = [
  {
    uuid: 'default',
    title: 'Brave Default Adblock Filters',
    hidden: true,
    default_enabled: true,
    first_party_protections: true,
    permission_mask: 1,
    sources: [{ url: 'https://lists/easylist.txt' }]
  },
  {
    uuid: 'E99CBD02-FFD1-4651-9BDD-6A9ED7B87819',
    title: 'Brave First Party Adblock Filters',
    hidden: true,
    default_enabled: true,
    permission_mask: 1,
    sources: [{ url: 'https://lists/firstparty.txt' }]
  },
  {
    uuid: 'AC023D22-AE88-4060-A978-4FEEEC4221693',
    title: 'Cookie notice blocker',
    default_enabled: true,
    permission_mask: 1,
    sources: [{ url: 'https://lists/cookies.txt' }]
  },
  {
    uuid: 'E2FA7D98-0BD5-493E-8AF4-950604ADE9CB',
    title: 'Tracking URL blocker',
    sources: [{ url: 'https://lists/tracking.txt' }]
  },
  {
    uuid: '9F38E77A-64AA-4C5F-AF37-727CAE1266FF',
    title: 'Brave IOS-Specific Filters',
    hidden: true,
    default_enabled: true,
    sources: [{ url: 'https://lists/ios.txt' }]
  },
  {
    uuid: 'A5E6EC21',
    title: 'Allow Facebook Embeds',
    hidden: true,
    sources: [{ url: 'https://lists/fb.txt' }]
  },
  {
    uuid: 'annoy',
    title: 'Annoying distractions blocker',
    sources: [{ url: 'https://lists/annoy.txt' }]
  },
  {
    uuid: 'ro',
    title: 'ROU: Romanian list',
    langs: ['ro'],
    sources: [{ url: 'https://lists/ro.txt' }]
  },
  {
    uuid: 'de',
    title: 'DEU: German list',
    langs: ['de'],
    sources: [{ url: 'https://lists/de.txt' }]
  }
]

describe('chooseAdblockSources', () => {
  it('takes Brave’s defaults, the cookie lists and the regional list for the language', () => {
    const { others, all } = chooseAdblockSources(catalog, DEFAULT_ADBLOCK_SETTINGS, ['ro-RO', 'en'])
    expect(others.map((source) => source.url)).toEqual(['https://lists/easylist.txt'])
    expect(all.map((source) => source.url)).toEqual([
      'https://lists/firstparty.txt',
      'https://lists/cookies.txt',
      'https://lists/tracking.txt',
      'https://lists/ro.txt'
    ])
    expect(others[0].trusted).toBe(true)
  })

  it('runs the tracking list only while Remove tracking from links is on', () => {
    const urls = (cleanLinks: boolean): string[] =>
      chooseAdblockSources(catalog, { ...DEFAULT_ADBLOCK_SETTINGS, cleanLinks }, ['en']).all.map(
        (source) => source.url
      )
    expect(urls(true)).toContain('https://lists/tracking.txt')
    expect(urls(false)).not.toContain('https://lists/tracking.txt')
  })

  it('follows the user’s switches and adds their own lists as untrusted', () => {
    const { all } = chooseAdblockSources(
      catalog,
      {
        ...DEFAULT_ADBLOCK_SETTINGS,
        cookieNotices: false,
        cleanLinks: false,
        extraLists: ['annoy'],
        offLists: ['ro'],
        customListUrls: ['https://mine.example/list.txt']
      },
      ['ro']
    )
    expect(all).toEqual([
      { url: 'https://lists/firstparty.txt', trusted: true },
      { url: 'https://lists/annoy.txt', trusted: false },
      { url: 'https://mine.example/list.txt', trusted: false }
    ])
  })
})

describe('adblockListViews', () => {
  it('hides mobile lists and Brave’s own hidden switches, and groups the rest', () => {
    const views = adblockListViews(catalog, DEFAULT_ADBLOCK_SETTINGS, ['en'])
    expect(views.map((view) => [view.uuid, view.group, view.on])).toEqual([
      ['default', 'core', true],
      ['E99CBD02-FFD1-4651-9BDD-6A9ED7B87819', 'core', true],
      ['AC023D22-AE88-4060-A978-4FEEEC4221693', 'cookies', true],
      ['annoy', 'annoyances', false],
      ['ro', 'regional', false],
      ['de', 'regional', false]
    ])
  })
})

describe('adblockOffSiteFor', () => {
  it('covers the site, www and its subdomains, but not lookalikes', () => {
    expect(adblockOffSiteFor('www.example.com', ['example.com'])).toBe('example.com')
    expect(adblockOffSiteFor('news.example.com', ['example.com'])).toBe('example.com')
    expect(adblockOffSiteFor('badexample.com', ['example.com'])).toBeNull()
    expect(adblockOffSiteFor('example.com', [])).toBeNull()
  })
})

describe('parseAdblockSettings', () => {
  it('falls back to Brave’s defaults and drops bad values', () => {
    expect(parseAdblockSettings(null)).toEqual(DEFAULT_ADBLOCK_SETTINGS)
    expect(
      parseAdblockSettings({
        level: 'loud',
        cookieNotices: 'yes',
        customListUrls: ['file:///etc/passwd', 'https://ok.example/l.txt'],
        offSites: ['Example.com', 'example.com', 3]
      })
    ).toEqual({
      ...DEFAULT_ADBLOCK_SETTINGS,
      customListUrls: ['https://ok.example/l.txt'],
      offSites: ['example.com']
    })
  })
})

describe('adblockRequestType', () => {
  it('maps Electron’s resource types to Brave’s request types', () => {
    expect(adblockRequestType('subFrame')).toBe('subdocument')
    expect(adblockRequestType('xhr')).toBe('xmlhttprequest')
    expect(adblockRequestType('somethingNew')).toBe('other')
  })
})
