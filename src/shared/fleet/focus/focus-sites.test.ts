import { describe, expect, it } from 'vitest'
import { newFocusSession } from './focus-session'
import {
  activeFocusBlocks,
  focusBlockForUrl,
  focusLockedAt,
  focusSiteMatches,
  focusSiteOfUrl,
  normalizeFocusSite,
  parseFocusSiteRule,
  type FocusSiteRule
} from './focus-sites'

const NOW = new Date(2026, 11, 17, 10, 0, 0).getTime()

function rule(site: string, mode: FocusSiteRule['mode'], minutes = 20): FocusSiteRule {
  return { id: `${mode}:${site}`, site, mode, minutes }
}

function session(blockSites: boolean, locked = false) {
  return newFocusSession({
    id: 's1',
    mood: 'deep',
    task: '',
    minutes: 25,
    quietAgents: true,
    blockSites,
    locked,
    now: NOW
  })
}

describe('normalizeFocusSite', () => {
  it('keeps the host without www and the path', () => {
    expect(normalizeFocusSite(' www.YouTube.com ')).toBe('youtube.com')
    expect(normalizeFocusSite('https://x.com/home/')).toBe('x.com/home')
    expect(normalizeFocusSite('localhost')).toBe('localhost')
  })

  it('refuses text that names no site', () => {
    expect(normalizeFocusSite('')).toBeNull()
    expect(normalizeFocusSite('news')).toBeNull()
    expect(normalizeFocusSite('file:///tmp/a.html')).toBeNull()
  })
})

describe('focusSiteMatches', () => {
  it('covers subdomains and paths under the rule', () => {
    expect(focusSiteMatches('youtube.com', 'https://m.youtube.com/watch?v=1')).toBe(true)
    expect(focusSiteMatches('x.com/home', 'https://x.com/home')).toBe(true)
    expect(focusSiteMatches('x.com/home', 'https://x.com/home/more')).toBe(true)
  })

  it('leaves other sites and paths alone', () => {
    expect(focusSiteMatches('youtube.com', 'https://notyoutube.com/')).toBe(false)
    expect(focusSiteMatches('x.com/home', 'https://x.com/homework')).toBe(false)
    expect(focusSiteMatches('x.com', 'data:text/html,')).toBe(false)
  })

  it('gives a page its host as the site', () => {
    expect(focusSiteOfUrl('https://www.reddit.com/r/all')).toBe('reddit.com')
    expect(focusSiteOfUrl('about:blank')).toBeNull()
  })
})

describe('activeFocusBlocks', () => {
  const rules = [
    rule('youtube.com', 'focus'),
    rule('x.com', 'always'),
    rule('reddit.com', 'budget')
  ]

  it('blocks focus rules only while a blocking session is in focus time', () => {
    const base = { rules, usedToday: {}, allows: {} }
    const sites = (s: ReturnType<typeof session> | null, now: number) =>
      activeFocusBlocks({ ...base, session: s, now }).map((block) => block.rule.site)
    expect(sites(session(true), NOW + 60_000)).toEqual(['youtube.com', 'x.com'])
    expect(sites(session(false), NOW + 60_000)).toEqual(['x.com'])
    expect(sites(session(true), NOW + 26 * 60_000)).toEqual(['x.com'])
    expect(sites(null, NOW)).toEqual(['x.com'])
  })

  it('blocks a budget once its minutes are used, until midnight', () => {
    const blocks = activeFocusBlocks({
      rules,
      session: null,
      usedToday: { 'budget:reddit.com': 20 * 60 },
      allows: {},
      now: NOW
    })
    const block = focusBlockForUrl(blocks, 'https://www.reddit.com/')
    expect(block?.rule.mode).toBe('budget')
    expect(block?.until).toBe(new Date(2026, 11, 18).getTime())
  })

  it('lets a rule through while "Open for 5 min" lasts', () => {
    const blocks = activeFocusBlocks({
      rules,
      session: null,
      usedToday: {},
      allows: { 'always:x.com': NOW + 1000 },
      now: NOW
    })
    expect(blocks).toEqual([])
  })
})

describe('focusLockedAt', () => {
  it('is locked only during the focus time of a locked session', () => {
    expect(focusLockedAt(session(true, true), NOW + 1000)).toBe(true)
    expect(focusLockedAt(session(true, true), NOW + 26 * 60_000)).toBe(false)
    expect(focusLockedAt(session(true, false), NOW + 1000)).toBe(false)
    expect(focusLockedAt(null, NOW)).toBe(false)
  })
})

describe('parseFocusSiteRule', () => {
  it('reads a stored rule and refuses a broken one', () => {
    expect(parseFocusSiteRule({ id: 'a', site: 'www.x.com', mode: 'budget', minutes: 15 })).toEqual(
      {
        id: 'a',
        site: 'x.com',
        mode: 'budget',
        minutes: 15
      }
    )
    expect(parseFocusSiteRule({ id: 'a', site: 'x.com', mode: 'sometimes', minutes: 1 })).toBeNull()
    expect(parseFocusSiteRule('x.com')).toBeNull()
  })
})
