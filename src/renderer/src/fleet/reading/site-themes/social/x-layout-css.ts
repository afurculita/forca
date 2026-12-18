// Forca fork: X's reading layout (fleet/plans/essential-sites.md, "X reading tools", FOR-455). Post
// text takes the size and font set in "Aa" with calm line spacing; the timeline becomes one centred
// column at the width set in "Aa"; the side column and X's nav clutter (Grok, Premium, Verified,
// Jobs, Communities, Lists) are hidden. Only while the 'layout' tool is on. Each rule has both of
// X's web apps: the older one marks things with data-testid, the newer one ("xweb") uses data-icon,
// data-slot and plain main + aside. Selectors follow Control Panel for Twitter
// (insin/control-panel-for-twitter, v5 script.js, read 2026-12-18).
import { fontRule } from '../site-recipes-more'
import type { SiteLook, SiteWidth } from '../site-look'

/** Post text: the older app's tweetText, and xweb's pre-wrapped text inside a post. */
export const X_POST_TEXT = [
  '[data-testid="tweetText"]',
  'article div[dir="auto"][class~="whitespace-pre-wrap"]'
].join(', ')

const COLUMN_WIDTHS: Record<Exclude<SiteWidth, 'site'>, string> = {
  narrow: '560px',
  medium: '680px',
  wide: '820px'
}

// Nav places: the older app's side nav and its More menu; xweb's side nav, its small-screen nav
// drawer and its menus.
const NAV = 'header nav, nav:has(> a[href="/home"]), [role="dialog"]:has(nav a[href="/logout"]) nav'
const MENUS = '[role="menu"], [data-slot="xds-menu-content"]'
const CLUTTER_LINKS =
  '[href$="/i/grok"], [href^="/i/premium"], [href^="/i/verified"], [href="/jobs"], [href$="/communities"]'

/** X's nav clutter, hidden while the reading layout is on. */
export const X_CLUTTER = [
  `:is(${NAV}, ${MENUS}) a:is(${CLUTTER_LINKS})`,
  `:is(${NAV}) a[href$="/lists"]`,
  // Grok: the older app's drawer; xweb's floating dock, its buttons and menu items.
  'div[data-testid="GrokDrawer"]',
  '[data-slot="xds-dock"] > [data-slot="xds-dock-window"]:has(> [data-slot="xds-dock-launcher"] [data-icon="icon-logo-grok"])',
  'button:has([data-icon="icon-logo-grok"])',
  '[data-slot="xds-menu-item"]:has([data-icon="icon-logo-grok"])',
  // xweb's Premium buttons in page headers and its inline upgrade callouts.
  'header[data-page-header] a[data-slot="xds-button"][href^="/i/premium_sign_up"]',
  '[data-slot="xds-callout"]:has(a[href^="/i/premium_sign_up"])'
].join(', ')

// The older app: the side column sits next to the primary column inside main.
const OLD_MAIN = 'main[role="main"]'
const OLD_COLUMN = '[data-testid="primaryColumn"]'
// xweb: the app frame holds a grid of main and the side column (aside).
const NEW_GRID = '[data-app-frame] div:has(> main + aside)'
const NEW_MAIN = `${NEW_GRID} > main`

/** The reading layout's CSS, or '' when the tool is off. */
export function xLayoutCss(look: SiteLook, on: boolean): string {
  if (!on) {
    return ''
  }
  const width = look.width === 'site' ? null : COLUMN_WIDTHS[look.width]
  const rules = [
    fontRule(`:is(${X_POST_TEXT}), :is(${X_POST_TEXT}) span`, look),
    `:is(${X_POST_TEXT}) { font-size: ${look.size}px !important; line-height: 1.55 !important; }`,
    `:is(${X_POST_TEXT}) span { font-size: inherit !important; line-height: inherit !important; }`,
    `:is(${X_CLUTTER}) { display: none !important; }`,
    // One centred column, no side column.
    `[data-testid="sidebarColumn"], ${NEW_GRID} > aside { display: none !important; }`,
    `header[role="banner"] { flex-grow: 0 !important; }`,
    `${OLD_MAIN} > div { width: 100% !important; max-width: none !important; }`,
    `${OLD_MAIN} div:has(> ${OLD_COLUMN}) { justify-content: center !important; }`,
    `${OLD_COLUMN} { margin-inline: auto !important; }`,
    `${NEW_GRID} { grid-template-columns: minmax(0, 1fr) !important; }`,
    `${NEW_MAIN} { justify-self: center !important; margin-inline: auto !important; }`
  ]
  if (width) {
    rules.push(
      `${OLD_COLUMN} { width: 100% !important; max-width: ${width} !important; }`,
      `${OLD_COLUMN} > div:first-child > div:last-child { max-width: none !important; }`,
      `${NEW_MAIN} { --x-timeline-max-width: ${width} !important; width: 100% !important; max-width: ${width} !important; }`
    )
  }
  return rules.filter(Boolean).join('\n')
}
