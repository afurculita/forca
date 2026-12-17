// Forca fork: theme recipes for Lobsters, Stack Exchange and Discourse forums (fleet/plans/site-themes.md,
// LOCAL-341). Each restyles only the text people write, like the Reddit and GitHub recipes: these
// sites keep their own layout and their own dark modes. Selectors were read off the live sites in
// December 2026.
import { READING_FONTS } from '../reading-theme'
import type { SiteLook } from './site-look'

/** The font rule for `selectors`, or '' to keep the site's font. */
export function fontRule(selectors: string, look: SiteLook): string {
  return look.font === 'site'
    ? ''
    : `${selectors} { font-family: ${READING_FONTS[look.font]} !important; }`
}

const codeSize = (look: SiteLook): number => Math.max(12, look.size - 3)

/** Lobsters: story text and comments; titles a little larger, bylines small. */
export function lobstersCss(look: SiteLook): string {
  const text = '.comment_text, .story_text'
  return [
    fontRule(`${text}, .story .link`, look),
    `${text} { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `${text} pre, ${text} code { font-size: ${codeSize(look)}px !important; }`,
    `.story .link { font-size: ${look.size + 1}px !important; line-height: 1.35 !important; }`,
    `.story .byline, .comment .byline { font-size: ${Math.max(12, look.size - 3)}px !important; }`
  ]
    .filter(Boolean)
    .join('\n')
}

/** Stack Overflow and the other Stack Exchange sites: questions, answers and comments. */
export function stackExchangeCss(look: SiteLook): string {
  return [
    fontRule('.s-prose, .comment-copy', look),
    `.s-prose { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `.s-prose pre, .s-prose code { font-size: ${codeSize(look)}px !important; }`,
    `.comment-copy { font-size: ${Math.max(13, look.size - 2)}px !important; line-height: 1.5 !important; }`
  ]
    .filter(Boolean)
    .join('\n')
}

/** Only pages that name Discourse as their generator; the tag is in the page head from the start. */
const DISCOURSE = 'html:has(> head > meta[name="generator"][content^="Discourse"])'

/** Discourse forums: the text of each post. */
export function discourseCss(look: SiteLook): string {
  return [
    fontRule(`${DISCOURSE} .cooked`, look),
    `${DISCOURSE} .cooked { font-size: ${look.size}px !important; line-height: 1.65 !important; }`,
    `${DISCOURSE} .cooked pre, ${DISCOURSE} .cooked code { font-size: ${codeSize(look)}px !important; }`
  ]
    .filter(Boolean)
    .join('\n')
}
