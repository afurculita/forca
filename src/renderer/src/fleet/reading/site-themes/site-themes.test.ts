import { describe, expect, it } from 'vitest'
import { parseReadingSites, setSiteLook, setSiteMode, setSiteShape } from '../reading-sites'
import { DEFAULT_SITE_LOOK, parseSiteLook, stepSiteSize } from './site-look'
import { SITE_RECIPES, siteRecipeFor } from './site-theme-recipes'
import { activeSiteTheme, siteModeOf } from './site-theme-state'

describe('siteRecipeFor', () => {
  it('finds the recipes made for a site', () => {
    expect(siteRecipeFor('news.ycombinator.com')?.id).toBe('hackernews')
    expect(siteRecipeFor('reddit.com')?.id).toBe('reddit')
    expect(siteRecipeFor('old.reddit.com')?.id).toBe('reddit')
    expect(siteRecipeFor('github.com')?.id).toBe('github')
    expect(siteRecipeFor('lobste.rs')?.id).toBe('lobsters')
    expect(siteRecipeFor('stackoverflow.com')?.id).toBe('stackexchange')
    expect(siteRecipeFor('ru.stackoverflow.com')?.id).toBe('stackexchange')
    expect(siteRecipeFor('unix.stackexchange.com')?.id).toBe('stackexchange')
    expect(siteRecipeFor('superuser.com')?.id).toBe('stackexchange')
    expect(siteRecipeFor('meta.stackoverflow.com')?.id).toBe('stackexchange')
    expect(siteRecipeFor('meta.discourse.org')?.id).toBe('discourse')
    expect(siteRecipeFor('users.rust-lang.org')?.id).toBe('discourse')
    expect(siteRecipeFor('community.openai.com')?.id).toBe('discourse')
    expect(siteRecipeFor('notreddit.com')).toBeNull()
    expect(siteRecipeFor('notstackoverflow.com')).toBeNull()
    expect(siteRecipeFor('example.com')).toBeNull()
  })
})

describe('activeSiteTheme', () => {
  it('turns a recipe site on by itself and leaves other sites as served', () => {
    expect(activeSiteTheme('news.ycombinator.com', undefined, true)?.recipe.id).toBe('hackernews')
    expect(activeSiteTheme('example.com', undefined, true)).toBeNull()
  })

  it("follows the person's choice over the default", () => {
    const off = { auto: false, theme: false, at: 1 }
    expect(activeSiteTheme('news.ycombinator.com', off, true)).toBeNull()
    const on = { auto: false, theme: true, at: 1 }
    expect(activeSiteTheme('example.com', on, true)?.recipe.id).toBe('general')
  })

  it('uses the kept look, else the recipe defaults, and nothing when themes are off', () => {
    const look = { ...DEFAULT_SITE_LOOK, size: 22 }
    expect(activeSiteTheme('github.com', { auto: false, look, at: 1 }, true)?.look.size).toBe(22)
    expect(activeSiteTheme('github.com', undefined, true)?.look).toEqual(
      SITE_RECIPES.github.defaults
    )
    expect(activeSiteTheme('github.com', undefined, false)).toBeNull()
    expect(activeSiteTheme(null, undefined, true)).toBeNull()
  })
})

describe('site modes in the site memory', () => {
  it('sets the theme and the reading view as one choice', () => {
    const theme = setSiteMode({}, 'a.com', 'theme', 5)
    expect(theme['a.com']).toEqual({ auto: false, theme: true, at: 5 })
    const reader = setSiteMode(theme, 'a.com', 'reader', 6)
    expect(reader['a.com']).toEqual({ auto: true, theme: false, at: 6 })
    const original = setSiteMode(reader, 'a.com', 'original', 7)
    expect(original['a.com']).toEqual({ auto: false, theme: false, at: 7 })
  })

  it('keeps the theme and look when the shape pick changes, and the reverse', () => {
    const look = { ...DEFAULT_SITE_LOOK, font: 'serif' as const }
    let sites = setSiteLook(setSiteMode({}, 'a.com', 'theme', 1), 'a.com', look, 2)
    sites = setSiteShape(sites, 'a.com', 'thread', 3)
    expect(sites['a.com']).toEqual({ auto: false, theme: true, look, shape: 'thread', at: 3 })
    sites = setSiteLook(sites, 'a.com', null, 4)
    expect(sites['a.com']).toEqual({ auto: false, theme: true, shape: 'thread', at: 4 })
  })

  it('reads theme choices and looks back, dropping broken parts', () => {
    const raw = JSON.stringify({
      'a.com': { auto: false, theme: false, at: 1 },
      'b.com': { auto: false, look: { size: 20, font: 'comic', colors: 'dark' }, at: 2 },
      'c.com': { auto: false, theme: 'yes', at: 3 }
    })
    const sites = parseReadingSites(raw)
    expect(sites['a.com']).toEqual({ auto: false, theme: false, at: 1 })
    expect(sites['b.com']?.look).toEqual({ ...DEFAULT_SITE_LOOK, size: 20, colors: 'dark' })
    expect(sites['c.com']).toEqual({ auto: false, at: 3 })
  })
})

describe('site looks', () => {
  it('parses only objects and steps sizes within the list', () => {
    expect(parseSiteLook('big')).toBeNull()
    expect(stepSiteSize(22, 1)).toBe(22)
    expect(stepSiteSize(14, -1)).toBe(14)
    expect(stepSiteSize(16, 1)).toBe(17)
  })
})

describe('recipe CSS', () => {
  it('sets the text size and leaves what is "site" alone', () => {
    const css = SITE_RECIPES.hackernews.css({ ...SITE_RECIPES.hackernews.defaults, size: 19 })
    expect(css).toContain('font-size: 19px')
    expect(css).toContain('#hnmain')
    expect(css).not.toContain('html, body')
    const plain = SITE_RECIPES.general.css(SITE_RECIPES.general.defaults)
    expect(plain).not.toContain('font-family')
    expect(plain).not.toContain('background')
  })

  it('paints the chosen colors', () => {
    const css = SITE_RECIPES.general.css({ ...SITE_RECIPES.general.defaults, colors: 'sepia' })
    expect(css).toContain('#f6eedd')
    expect(css).toContain('color-scheme: light')
  })
})

describe('more recipes', () => {
  it('restyles only Discourse pages, by the generator tag in their head', () => {
    const css = SITE_RECIPES.discourse.css(SITE_RECIPES.discourse.defaults)
    const rules = css.split('\n').filter(Boolean)
    expect(rules.length).toBeGreaterThan(0)
    for (const rule of rules) {
      expect(
        rule.startsWith('html:has(> head > meta[name="generator"][content^="Discourse"])')
      ).toBe(true)
    }
  })

  it('sizes the text people write on Lobsters and Stack Exchange', () => {
    const look = { ...SITE_RECIPES.lobsters.defaults, size: 19, font: 'serif' as const }
    expect(SITE_RECIPES.lobsters.css(look)).toContain(
      '.comment_text, .story_text { font-size: 19px'
    )
    expect(SITE_RECIPES.lobsters.css(look)).toContain('font-family')
    expect(SITE_RECIPES.stackexchange.css(look)).toContain('.s-prose { font-size: 19px')
    expect(SITE_RECIPES.stackexchange.css(SITE_RECIPES.stackexchange.defaults)).not.toContain(
      'font-family'
    )
  })

  it('gives Hacker News lists smaller titles than a story page', () => {
    const css = SITE_RECIPES.hackernews.css({ ...SITE_RECIPES.hackernews.defaults, size: 16 })
    expect(css).toContain('.titleline { font-size: 17px')
    expect(css).toContain('.fatitem .titleline { font-size: 19px')
  })
})

describe('siteModeOf', () => {
  it('reads how a remembered site shows from its record', () => {
    expect(siteModeOf('example.com', { auto: true, at: 1 })).toBe('reader')
    expect(siteModeOf('example.com', { auto: false, at: 1 })).toBe('original')
    expect(siteModeOf('example.com', { auto: false, theme: true, at: 1 })).toBe('theme')
    // A recipe site the person left alone shows its theme; turned off, the original.
    expect(siteModeOf('news.ycombinator.com', { auto: false, at: 1 })).toBe('theme')
    expect(siteModeOf('news.ycombinator.com', { auto: false, theme: false, at: 1 })).toBe(
      'original'
    )
  })
})
