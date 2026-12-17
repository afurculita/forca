import { describe, expect, it } from 'vitest'
import {
  CALM_SITES,
  calmHideCss,
  calmSearchUrl,
  calmSiteOfUrl,
  isCalmFeedUrl,
  isCalmSiteId
} from './calm-rules'

function site(url: string) {
  const found = calmSiteOfUrl(url)
  if (!found) {
    throw new Error(`no calm site for ${url}`)
  }
  return found
}

describe('calm rules', () => {
  it('finds the site of a page, subdomains too', () => {
    expect(calmSiteOfUrl('https://www.youtube.com/')?.id).toBe('youtube')
    expect(calmSiteOfUrl('https://m.youtube.com/watch?v=1')?.id).toBe('youtube')
    expect(calmSiteOfUrl('https://twitter.com/home')?.id).toBe('x')
    expect(calmSiteOfUrl('https://notreddit.com/')).toBeNull()
    expect(calmSiteOfUrl('data:text/html,')).toBeNull()
  })

  it('knows feed pages from the rest', () => {
    const youtube = site('https://www.youtube.com/')
    expect(isCalmFeedUrl(youtube, 'https://www.youtube.com/')).toBe(true)
    expect(isCalmFeedUrl(youtube, 'https://www.youtube.com/shorts/abc')).toBe(true)
    expect(isCalmFeedUrl(youtube, 'https://www.youtube.com/watch?v=1')).toBe(false)
    expect(isCalmFeedUrl(youtube, 'https://www.youtube.com/results?search_query=a')).toBe(false)
    const reddit = site('https://www.reddit.com/')
    expect(isCalmFeedUrl(reddit, 'https://www.reddit.com/r/popular/')).toBe(true)
    expect(isCalmFeedUrl(reddit, 'https://www.reddit.com/r/typescript/')).toBe(false)
    const instagram = site('https://www.instagram.com/')
    expect(isCalmFeedUrl(instagram, 'https://www.instagram.com/explore/')).toBe(true)
    expect(isCalmFeedUrl(instagram, 'https://www.instagram.com/explore/search/keyword/?q=a')).toBe(
      false
    )
  })

  it('makes the hide CSS and the search address', () => {
    expect(calmHideCss(site('https://www.youtube.com/'))).toBe('')
    expect(calmHideCss(site('https://www.linkedin.com/feed/'))).toBe(
      'aside.scaffold-layout__aside { display: none !important; }'
    )
    expect(calmSearchUrl(site('https://x.com/home'), ' rust & go ')).toBe(
      'https://x.com/search?q=rust%20%26%20go'
    )
  })

  it('has one rule per id', () => {
    expect(new Set(CALM_SITES.map((entry) => entry.id)).size).toBe(CALM_SITES.length)
    expect(isCalmSiteId('reddit')).toBe(true)
    expect(isCalmSiteId('tiktok')).toBe(false)
  })
})
