import { describe, expect, it } from 'vitest'
import {
  parseSiteThemeTable,
  siteThemeCssFor
} from '../../../../../shared/fleet/site-themes/site-theme-table'
import { SITE_RECIPES } from './site-theme-recipes'
import { siteThemeTable } from './site-theme-sync'

const HN = 'https://news.ycombinator.com/item?id=1'

describe('site theme table', () => {
  it('gives a recipe site its default CSS when the person chose nothing', () => {
    const table = siteThemeTable({}, true)
    const css = siteThemeCssFor(table, HN)
    expect(css).toBe(SITE_RECIPES.hackernews.css(SITE_RECIPES.hackernews.defaults))
    expect(siteThemeCssFor(table, 'https://old.reddit.com/r/x')).toBe(
      SITE_RECIPES.reddit.css(SITE_RECIPES.reddit.defaults)
    )
    expect(siteThemeCssFor(table, 'https://lobste.rs/s/abc/x')).toBe(
      SITE_RECIPES.lobsters.css(SITE_RECIPES.lobsters.defaults)
    )
    expect(siteThemeCssFor(table, 'https://example.com/')).toBe('')
    // A table sent over IPC keeps every recipe but the general one.
    expect(Object.keys(parseSiteThemeTable(table).recipes).toSorted()).toEqual([
      'discourse',
      'facebook',
      'github',
      'gmail',
      'google',
      'hackernews',
      'instagram',
      'lobsters',
      'reddit',
      'stackexchange',
      'x'
    ])
  })

  it("follows the person's choices: off, a look of their own, the general theme", () => {
    const look = { ...SITE_RECIPES.hackernews.defaults, size: 20 }
    const general = { ...SITE_RECIPES.general.defaults, colors: 'dark' as const }
    const table = siteThemeTable(
      {
        'news.ycombinator.com': { auto: false, at: 1, look },
        'github.com': { auto: false, at: 1, theme: false },
        'example.com': { auto: false, at: 1, theme: true, look: general },
        'plain.org': { at: 1, auto: true }
      },
      true
    )
    expect(siteThemeCssFor(table, HN)).toBe(SITE_RECIPES.hackernews.css(look))
    expect(siteThemeCssFor(table, 'https://github.com/a/b')).toBe('')
    expect(siteThemeCssFor(table, 'https://www.example.com/x')).toBe(
      SITE_RECIPES.general.css(general)
    )
    expect(Object.keys(table.sites)).not.toContain('plain.org')
  })

  it('is empty with site themes off, and for anything that is not a table', () => {
    expect(siteThemeCssFor(siteThemeTable({}, false), HN)).toBe('')
    expect(siteThemeCssFor(parseSiteThemeTable('nope'), HN)).toBe('')
    expect(siteThemeCssFor(parseSiteThemeTable({ recipes: { hackernews: 5 } }), HN)).toBe('')
    expect(siteThemeCssFor(HN_TABLE, 'file:///x')).toBe('')
  })
})

const HN_TABLE = parseSiteThemeTable({ sites: {}, recipes: { hackernews: 'a{}' } })
