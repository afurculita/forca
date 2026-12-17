// Forca fork: site theme recipes (fleet/plans/site-themes.md). A recipe restyles the live page with
// CSS: the page stays the site's own, so voting, replying, folding and signing in keep working. A
// site with a recipe gets its theme by itself; the general recipe works on any site, only when the
// person turns it on. Rules use !important because they go in after the page's own styles.
import { READING_FONTS, READING_MONO, READING_THEMES } from '../reading-theme'
import type { SiteLook } from './site-look'

export type SiteRecipeId = 'hackernews' | 'reddit' | 'github' | 'general'

export type SiteRecipe = {
  id: SiteRecipeId
  /** Which look settings the recipe can honor. */
  supports: { width: boolean; colors: boolean; fold: boolean; poster: boolean }
  defaults: SiteLook
  css: (look: SiteLook) => string
}

const PAGE_WIDTHS = { narrow: '720px', medium: '880px', wide: '1080px' } as const

function fontRule(selectors: string, look: SiteLook): string {
  return look.font === 'site'
    ? ''
    : `${selectors} { font-family: ${READING_FONTS[look.font]} !important; }`
}

const HN_TEXT = '.toptext, .commtext, .comment'
const HN_SMALL = '.subtext, .subline, .comhead, .sitebit, .navs, .reply, .reply font'

function hackerNewsCss(look: SiteLook): string {
  const rules = [
    fontRule(`${HN_TEXT}, .titleline, ${HN_SMALL}, .pagetop, td.title`, look),
    `${HN_TEXT} { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `.commtext p, .toptext p { margin: 0.6em 0 0 !important; }`,
    `.commtext pre, .toptext pre { font-family: ${READING_MONO} !important; font-size: ${look.size - 3}px !important; white-space: pre-wrap !important; }`,
    `.titleline { font-size: ${look.size + 3}px !important; line-height: 1.3 !important; }`,
    `${HN_SMALL} { font-size: ${Math.max(12, look.size - 4)}px !important; }`,
    `.comhead a.hnuser { font-weight: 600 !important; }`,
    `tr.athing.comtr > td { padding-top: 0.55em !important; }`,
    // A thin line per level shows who answers whom; the indent cell is 40px a level.
    `td.ind:not([indent="0"]) { background-image: repeating-linear-gradient(to right, transparent 0 18px, rgba(128, 128, 128, 0.28) 18px 19px, transparent 19px 40px) !important; }`,
    `a.togg { display: inline-block !important; padding: 0 0.35em !important; }`,
    `a.hnuser.forca-poster { padding: 0 0.3em !important; border-radius: 3px !important; background: rgba(255, 102, 0, 0.16) !important; }`,
    `tr.forca-folded { display: none !important; }`,
    `button[data-forca-fold] { all: unset; cursor: pointer; display: inline-block; margin-top: 0.5em; font-size: ${Math.max(12, look.size - 4)}px; color: #828282; }`,
    `button[data-forca-fold]:hover { text-decoration: underline; }`
  ]
  if (look.width !== 'site') {
    rules.push(
      `#hnmain { width: 100% !important; max-width: ${PAGE_WIDTHS[look.width]} !important; margin: 0 auto !important; }`
    )
  }
  if (look.colors !== 'site') {
    const c = READING_THEMES[look.colors]
    rules.push(
      `html, body, #hnmain, #hnmain td:not([bgcolor]) { background-color: ${c.bg} !important; }`,
      `body, td, .commtext, .toptext, .titleline > a, .title a { color: ${c.fg} !important; }`,
      `${HN_SMALL}, .comhead a, .subtext a, .sitestr, .rank { color: ${c.muted} !important; }`,
      `.commtext a, .toptext a { color: ${c.link} !important; }`,
      // Down-voted comments keep fading, now by opacity: their own grays would fight the colors.
      `.commtext:not(.c00) { opacity: 0.62 !important; }`,
      `input, textarea { background: ${c.codeBg} !important; color: ${c.fg} !important; border: 1px solid ${c.rule} !important; }`
    )
  }
  return rules.filter(Boolean).join('\n')
}

// Reddit: the new site keeps comment and post text in the page's own DOM (slots), old Reddit uses
// .md. The rest lives in shadow roots, so only the text is restyled; Reddit has its own dark mode.
const REDDIT_TEXT =
  '[slot="comment"], [slot="comment"] p, [slot="comment"] li, [slot="text-body"] p, [slot="text-body"] li, .usertext-body .md, .usertext-body .md p, .usertext-body .md li'

function redditCss(look: SiteLook): string {
  return [
    fontRule(REDDIT_TEXT, look),
    `${REDDIT_TEXT} { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `.usertext-body .md { max-width: 72ch !important; }`
  ]
    .filter(Boolean)
    .join('\n')
}

// GitHub: issues, pull requests, discussions and READMEs all write text in .markdown-body.
function githubCss(look: SiteLook): string {
  return [
    fontRule('.markdown-body', look),
    `.markdown-body { font-size: ${look.size}px !important; line-height: 1.65 !important; }`,
    `.markdown-body pre, .markdown-body code { font-size: ${Math.max(12, look.size - 4)}px !important; }`
  ]
    .filter(Boolean)
    .join('\n')
}

const GENERAL_TEXT = 'p, li, dd, blockquote, figcaption'

/** Any site: text font and size, and on request one calm palette over the whole page. */
function generalCss(look: SiteLook): string {
  const rules = [
    fontRule(GENERAL_TEXT, look),
    `${GENERAL_TEXT} { font-size: ${look.size}px !important; line-height: 1.6 !important; }`
  ]
  if (look.colors !== 'site') {
    const c = READING_THEMES[look.colors]
    rules.push(
      `html, body { background: ${c.bg} !important; color: ${c.fg} !important; color-scheme: ${look.colors === 'dark' ? 'dark' : 'light'} !important; }`,
      `body *:not(img):not(video):not(svg):not(svg *):not(canvas):not(picture):not(iframe) { background-color: transparent !important; color: inherit !important; border-color: ${c.rule} !important; }`,
      `a, a * { color: ${c.link} !important; }`,
      `pre, code { background-color: ${c.codeBg} !important; }`
    )
  }
  return rules.filter(Boolean).join('\n')
}

export const SITE_RECIPES: Record<SiteRecipeId, SiteRecipe> = {
  hackernews: {
    id: 'hackernews',
    supports: { width: true, colors: true, fold: true, poster: true },
    defaults: {
      size: 16,
      font: 'sans',
      width: 'medium',
      colors: 'site',
      fold: 4,
      markPoster: true
    },
    css: hackerNewsCss
  },
  reddit: {
    id: 'reddit',
    supports: { width: false, colors: false, fold: false, poster: false },
    defaults: { size: 17, font: 'site', width: 'site', colors: 'site', fold: 0, markPoster: false },
    css: redditCss
  },
  github: {
    id: 'github',
    supports: { width: false, colors: false, fold: false, poster: false },
    defaults: { size: 16, font: 'site', width: 'site', colors: 'site', fold: 0, markPoster: false },
    css: githubCss
  },
  general: {
    id: 'general',
    supports: { width: false, colors: true, fold: false, poster: false },
    defaults: { size: 18, font: 'site', width: 'site', colors: 'site', fold: 0, markPoster: false },
    css: generalCss
  }
}

/** The recipe made for a site, or null when only the general one fits. */
export function siteRecipeFor(host: string): SiteRecipe | null {
  if (host === 'news.ycombinator.com') {
    return SITE_RECIPES.hackernews
  }
  if (host === 'reddit.com' || host.endsWith('.reddit.com')) {
    return SITE_RECIPES.reddit
  }
  if (host === 'github.com') {
    return SITE_RECIPES.github
  }
  return null
}
