// Forca fork: site theme recipes (fleet/plans/site-themes.md). A recipe restyles the live page with
// CSS: the page stays the site's own, so voting, replying, folding and signing in keep working. A
// site with a recipe gets its theme by itself; the general recipe works on any site, only when the
// person turns it on. Rules use !important because they go in after the page's own styles.
import { READING_THEMES } from '../reading-theme'
import { hackerNewsCss } from './hn/hn-css'
import { HN_TOOL_DEFAULTS } from './hn/hn-guest-types'
import { googleCss } from './google/google-css'
import { GOOGLE_TOOL_DEFAULTS } from './google/google-guest-types'
import { socialCss } from './social/social-css'
import { SOCIAL_TOOL_DEFAULTS, type SocialSite } from './social/social-types'
import { xLayoutCss } from './social/x-layout-css'
import { gmailCss } from './social/social-gmail'
import type { SiteLook } from './site-look'
import { discourseCss, fontRule, lobstersCss, stackExchangeCss } from './site-recipes-more'
import {
  siteRecipeIdFor,
  type SiteRecipeId
} from '../../../../../shared/fleet/site-themes/site-theme-table'

export type { SiteRecipeId }

export type SiteRecipe = {
  id: SiteRecipeId
  /** Which look settings the recipe can honor. `text: false`: no size or font (tools only). */
  supports: {
    width: boolean
    colors: boolean
    fold: boolean
    poster: boolean
    tools: boolean
    text?: boolean
  }
  defaults: SiteLook
  css: (look: SiteLook) => string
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

/** Facebook and Instagram keep their own look; the recipe carries only the tools
 * (fleet/plans/essential-sites.md, step 4). X also sets post text and the column width, used by its
 * reading layout tool (FOR-455). */
function socialRecipe(site: SocialSite): SiteRecipe {
  const x = site === 'x'
  // Reddit keeps its text size and font rows from before its tools came (step 5, FOR-399).
  const reddit = site === 'reddit'
  // Gmail: the text size and font of the open mail (step 6, FOR-400).
  const gmail = site === 'gmail'
  return {
    id: site,
    supports: {
      width: x,
      colors: false,
      fold: false,
      poster: false,
      tools: true,
      text: x || reddit || gmail
    },
    defaults: {
      size: reddit ? 17 : gmail ? 14 : 16,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: { ...SOCIAL_TOOL_DEFAULTS }
    },
    css: (look) => {
      const tools = { ...SOCIAL_TOOL_DEFAULTS, ...look.extras }
      const css = socialCss(site, tools)
      if (gmail) {
        return [gmailCss(look, tools), fontRule('.a3s', look), css].filter(Boolean).join('\n')
      }
      if (reddit) {
        return [redditCss(look), css].filter(Boolean).join('\n')
      }
      return x ? [css, xLayoutCss(look, tools.layout)].filter(Boolean).join('\n') : css
    }
  }
}

export const SITE_RECIPES: Record<SiteRecipeId, SiteRecipe> = {
  facebook: socialRecipe('facebook'),
  instagram: socialRecipe('instagram'),
  x: socialRecipe('x'),
  // Google Search keeps its own look (decided 2026-12-18); the recipe carries only the tools
  // (fleet/plans/essential-sites.md, step 3).
  google: {
    id: 'google',
    supports: { width: false, colors: false, fold: false, poster: false, tools: true, text: false },
    defaults: {
      size: 16,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: { ...GOOGLE_TOOL_DEFAULTS }
    },
    css: () => googleCss()
  },
  hackernews: {
    id: 'hackernews',
    supports: { width: true, colors: true, fold: true, poster: true, tools: true },
    defaults: {
      size: 16,
      font: 'sans',
      width: 'medium',
      colors: 'site',
      fold: 4,
      markPoster: true,
      extras: { ...HN_TOOL_DEFAULTS }
    },
    css: hackerNewsCss
  },
  reddit: socialRecipe('reddit'),
  gmail: socialRecipe('gmail'),
  github: {
    id: 'github',
    supports: { width: false, colors: false, fold: false, poster: false, tools: false },
    defaults: {
      size: 16,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: {}
    },
    css: githubCss
  },
  lobsters: {
    id: 'lobsters',
    supports: { width: false, colors: false, fold: false, poster: false, tools: false },
    defaults: {
      size: 17,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: {}
    },
    css: lobstersCss
  },
  stackexchange: {
    id: 'stackexchange',
    supports: { width: false, colors: false, fold: false, poster: false, tools: false },
    defaults: {
      size: 16,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: {}
    },
    css: stackExchangeCss
  },
  discourse: {
    id: 'discourse',
    supports: { width: false, colors: false, fold: false, poster: false, tools: false },
    defaults: {
      size: 17,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: {}
    },
    css: discourseCss
  },
  general: {
    id: 'general',
    supports: { width: false, colors: true, fold: false, poster: false, tools: false },
    defaults: {
      size: 18,
      font: 'site',
      width: 'site',
      colors: 'site',
      fold: 0,
      markPoster: false,
      extras: {}
    },
    css: generalCss
  }
}

/** The recipe made for a site, or null when only the general one fits. */
export function siteRecipeFor(host: string): SiteRecipe | null {
  const id = siteRecipeIdFor(host)
  return id ? SITE_RECIPES[id] : null
}
