import { describe, expect, it } from 'vitest'
import {
  MAX_READING_SITES,
  forgetSite,
  stopAutoOpen,
  leaveKeepsSite,
  parseReadingSites,
  readingSiteKey,
  rememberSite,
  setSiteShape,
  type ReadingSites
} from './reading-sites'

describe('readingSiteKey', () => {
  it('is the host, lowercased, without a leading www.', () => {
    expect(readingSiteKey('https://WWW.Example.COM/a/b?c=1#d')).toBe('example.com')
    expect(readingSiteKey('http://news.example.com:8080/item')).toBe('news.example.com')
    expect(readingSiteKey('http://127.0.0.1:4000/a')).toBe('127.0.0.1')
    expect(readingSiteKey('https://www2.example.com/')).toBe('www2.example.com')
  })

  it('has no site for other addresses', () => {
    expect(readingSiteKey('file:///Users/a/notes.html')).toBeNull()
    expect(readingSiteKey('about:blank')).toBeNull()
    expect(readingSiteKey('not a url')).toBeNull()
    expect(readingSiteKey('')).toBeNull()
  })
})

describe('leaveKeepsSite', () => {
  it('keeps the site when the page is left from the view, forgets it on purpose', () => {
    expect(leaveKeepsSite('link')).toBe(true)
    expect(leaveKeepsSite('navigate')).toBe(true)
    expect(leaveKeepsSite('tab-closed')).toBe(true)
    expect(leaveKeepsSite('purpose')).toBe(false)
  })
})

describe('remember, forget and shape', () => {
  it('remembers a site and keeps its shape pick', () => {
    const picked = setSiteShape({}, 'example.com', 'product', 1)
    expect(picked).toEqual({ 'example.com': { auto: false, shape: 'product', at: 1 } })
    expect(rememberSite(picked, 'example.com', 2)).toEqual({
      'example.com': { auto: true, shape: 'product', at: 2 }
    })
  })

  it('forgets the site with its shape pick', () => {
    const sites = rememberSite(setSiteShape({}, 'example.com', 'docs', 1), 'example.com', 2)
    expect(forgetSite(sites, 'example.com')).toEqual({})
    const none: ReadingSites = {}
    expect(forgetSite(none, 'example.com')).toBe(none)
  })

  it('stops opening by itself but keeps the shape pick', () => {
    const sites = rememberSite(setSiteShape({}, 'a.com', 'product', 1), 'a.com', 2)
    expect(stopAutoOpen(sites, 'a.com')).toEqual({
      'a.com': { auto: false, shape: 'product', at: 2 }
    })
    expect(stopAutoOpen(rememberSite({}, 'b.com', 1), 'b.com')).toEqual({})
    const none: ReadingSites = {}
    expect(stopAutoOpen(none, 'c.com')).toBe(none)
  })

  it('clears the shape with "Auto" and drops an entry that says nothing', () => {
    const remembered = rememberSite(setSiteShape({}, 'a.com', 'news', 1), 'a.com', 2)
    expect(setSiteShape(remembered, 'a.com', null, 3)).toEqual({ 'a.com': { auto: true, at: 3 } })
    expect(setSiteShape(setSiteShape({}, 'b.com', 'news', 1), 'b.com', null, 2)).toEqual({})
  })

  it('keeps the 500 most recent sites', () => {
    let sites: ReadingSites = {}
    for (let index = 0; index < MAX_READING_SITES + 20; index += 1) {
      sites = rememberSite(sites, `site${index}.com`, index)
    }
    expect(Object.keys(sites)).toHaveLength(MAX_READING_SITES)
    expect(sites['site0.com']).toBeUndefined()
    expect(sites['site19.com']).toBeUndefined()
    expect(sites['site20.com']).toEqual({ auto: true, at: 20 })
    expect(sites[`site${MAX_READING_SITES + 19}.com`]).toBeDefined()
  })
})

describe('parseReadingSites', () => {
  it('reads stored sites', () => {
    const raw = JSON.stringify({
      'example.com': { auto: true, shape: 'product', at: 5 },
      'b.org': { auto: false, shape: 'paper', at: 6 }
    })
    expect(parseReadingSites(raw)).toEqual({
      'example.com': { auto: true, shape: 'product', at: 5 },
      'b.org': { auto: false, shape: 'paper', at: 6 }
    })
  })

  it('reads bad data as no sites', () => {
    expect(parseReadingSites(null)).toEqual({})
    expect(parseReadingSites('')).toEqual({})
    expect(parseReadingSites('{oops')).toEqual({})
    expect(parseReadingSites('[1,2]')).toEqual({})
    expect(parseReadingSites('"text"')).toEqual({})
    expect(parseReadingSites('null')).toEqual({})
  })

  it('drops broken entries and unknown shapes', () => {
    const raw = JSON.stringify({
      'ok.com': { auto: true, at: 1 },
      'no-at.com': { auto: true },
      'bad-auto.com': { auto: 'yes', at: 1 },
      'text.com': 'auto',
      'odd-shape.com': { auto: true, shape: 'poster', at: 2 }
    })
    expect(parseReadingSites(raw)).toEqual({
      'ok.com': { auto: true, at: 1 },
      'odd-shape.com': { auto: true, at: 2 }
    })
  })

  it('caps a stored list that grew too long', () => {
    const stored = Object.fromEntries(
      Array.from({ length: MAX_READING_SITES + 5 }, (_, index) => [
        `s${index}.com`,
        { auto: true, at: index }
      ])
    )
    const sites = parseReadingSites(JSON.stringify(stored))
    expect(Object.keys(sites)).toHaveLength(MAX_READING_SITES)
    expect(sites['s4.com']).toBeUndefined()
    expect(sites['s5.com']).toBeDefined()
  })
})
