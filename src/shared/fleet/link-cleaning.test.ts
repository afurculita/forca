import { describe, expect, it } from 'vitest'
import { cleanLink, isShortLink, stripTracking, unwrapRedirect } from './link-cleaning'

const real = 'https://linear.app/acme/issue/ENG-12'

describe('unwrapRedirect', () => {
  it('takes the address out of Slack, Google, Outlook and Teams wrappers', () => {
    const encoded = encodeURIComponent(real)
    expect(unwrapRedirect(`https://slack-redirect.com/link?url=${encoded}&v=3`)).toBe(real)
    expect(unwrapRedirect(`https://slack-redir.net/link?url=${encoded}`)).toBe(real)
    expect(unwrapRedirect(`https://www.google.com/url?q=${encoded}&sa=D&ust=1`)).toBe(real)
    expect(unwrapRedirect(`https://www.google.co.uk/url?url=${encoded}`)).toBe(real)
    expect(
      unwrapRedirect(
        `https://eur01.safelinks.protection.outlook.com/?url=${encoded}&data=05%7C02&reserved=0`
      )
    ).toBe(real)
    expect(
      unwrapRedirect(
        `https://statics.teams.cdn.office.net/evergreen-assets/safelinks/1/atp-safelinks.html?url=${encoded}`
      )
    ).toBe(real)
    expect(unwrapRedirect(`https://l.facebook.com/l.php?u=${encoded}&h=AT0`)).toBe(real)
  })

  it('unwraps a wrapper inside a wrapper', () => {
    const google = `https://www.google.com/url?q=${encodeURIComponent(real)}`
    const safe = `https://nam02.safelinks.protection.outlook.com/?url=${encodeURIComponent(google)}`
    expect(unwrapRedirect(safe)).toBe(real)
  })

  it('leaves other links and wrappers without a web address alone', () => {
    expect(unwrapRedirect(real)).toBe(real)
    expect(unwrapRedirect('https://www.google.com/search?q=forca')).toBe(
      'https://www.google.com/search?q=forca'
    )
    expect(unwrapRedirect('https://www.google.com/url?q=javascript:alert(1)')).toBe(
      'https://www.google.com/url?q=javascript:alert(1)'
    )
  })
})

describe('stripTracking', () => {
  it('drops utm and click ids, keeping the rest and the #part', () => {
    expect(
      stripTracking('https://example.com/post?id=7&utm_source=x&UTM_Medium=y&fbclid=abc#top')
    ).toBe('https://example.com/post?id=7#top')
    expect(stripTracking('https://example.com/?gclid=1&msclkid=2')).toBe('https://example.com/')
  })

  it('drops site-only tracking only on that site', () => {
    expect(stripTracking('https://www.youtube.com/watch?v=abc&si=xyz&t=42')).toBe(
      'https://www.youtube.com/watch?v=abc&t=42'
    )
    expect(stripTracking('https://example.com/?si=keep')).toBe('https://example.com/?si=keep')
  })

  it('gives the same string back when there is nothing to drop', () => {
    const odd = 'https://example.com/a?b=c%20d&e'
    expect(stripTracking(odd)).toBe(odd)
    expect(stripTracking('not a link')).toBe('not a link')
  })
})

describe('cleanLink', () => {
  it('unwraps first, then strips', () => {
    const inner = `${real}?utm_source=slack`
    expect(cleanLink(`https://slack-redirect.com/link?url=${encodeURIComponent(inner)}`)).toBe(real)
  })
})

describe('isShortLink', () => {
  it('knows the common shorteners', () => {
    expect(isShortLink('https://bit.ly/3abc')).toBe(true)
    expect(isShortLink('https://t.co/xyz')).toBe(true)
    expect(isShortLink('https://www.tinyurl.com/x')).toBe(true)
    expect(isShortLink(real)).toBe(false)
  })
})
