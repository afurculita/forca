// Forca fork: the Facebook, Instagram and X tools' look (fleet/plans/essential-sites.md, step 4,
// LOCAL-398). A folded post shows only its faded line; hidden counts become a dotted mark that
// shows the number on hover. The page keeps its own look otherwise.
import { FACEBOOK_COUNT_SELECTOR, FACEBOOK_SUGGESTED_LINKS } from './social-facebook'
import { INSTAGRAM_COUNT_SELECTOR, INSTAGRAM_SUGGESTED_LINKS } from './social-instagram'
import type { SocialSite, SocialTool } from './social-types'
import { redditToolCss } from './social-reddit'
import { X_COUNT_SELECTOR } from './social-x'

const COUNTS: Record<SocialSite, string> = {
  facebook: FACEBOOK_COUNT_SELECTOR,
  instagram: INSTAGRAM_COUNT_SELECTOR,
  x: X_COUNT_SELECTOR,
  reddit: '',
  gmail: '',
  github: ''
}

const SUGGESTED_LINKS: Partial<Record<SocialSite, string>> = {
  facebook: FACEBOOK_SUGGESTED_LINKS,
  instagram: INSTAGRAM_SUGGESTED_LINKS
}

const BASE = `
[data-forca-s-fold]:not([data-forca-s-open]) > :not([data-forca-s-line]) { display: none !important; }
[data-forca-s-open] > [data-forca-s-line="fold"] { display: none !important; }
[data-forca-s-fold][data-forca-s-outside]:not([data-forca-s-open]) { display: none !important; }
[data-forca-s-line] {
  display: flex !important; align-items: baseline; gap: 4px;
  padding: 6px 12px !important; font: 12.5px/1.4 system-ui, -apple-system, sans-serif !important;
  color: inherit !important; opacity: 0.55;
}
[data-forca-s-line="fold"] span { flex: 1; }
[data-forca-s-line]:hover { opacity: 0.85; }
[data-forca-s-line] button {
  all: unset; cursor: pointer; color: #1d9bf0 !important; font: inherit !important;
}
[data-forca-s-line] button:hover { text-decoration: underline; }
[data-forca-s-line="thread"] { opacity: 0.75; border-bottom: 1px solid rgb(127 127 127 / 0.2); }
[data-forca-x-new] {
  background-image: radial-gradient(circle, #1d9bf0 0 3px, transparent 3.5px) !important;
  background-repeat: no-repeat !important; background-size: 8px 8px !important;
  background-position: 4px 22px !important;
}
[data-forca-s-line="caught-up"] {
  justify-content: center; opacity: 0.75; border-bottom: 1px solid rgb(127 127 127 / 0.2);
}
`

/** The CSS for a site, with only the switched-on tools. */
export function socialCss(site: SocialSite, tools: Record<SocialTool, boolean>): string {
  const rules = [BASE]
  const counts = COUNTS[site]
  if (tools.hideCounts && counts) {
    rules.push(
      `:is(${counts}) { color: transparent !important; text-shadow: none !important; border-bottom: 1px dotted rgb(127 127 127 / 0.6) !important; }`,
      `:is(${counts}):hover, :is(a, button, [role="button"], [role="link"]):hover :is(${counts}) { color: inherit !important; border-bottom-color: transparent !important; }`
    )
  }
  const links = SUGGESTED_LINKS[site]
  if (tools.hideSuggested && links) {
    rules.push(`:is(${links}) { display: none !important; }`)
  }
  if (site === 'reddit') {
    rules.push(redditToolCss(tools))
  }
  return rules.join('\n')
}
