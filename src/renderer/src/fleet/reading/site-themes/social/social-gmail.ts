// Forca fork: what Forca knows about Gmail's page (fleet/plans/essential-sites.md, step 6,
// FOR-400). Gmail's class names are short and fixed; these were read from the live site on
// 2026-12-19 (signed in): the left menu `div[role=navigation].aeN` in `.aqk`, the right side panel
// `div[role=complementary]` in `.bAw`, mail rows `tr.zA`, the open mail's text `.a3s`, the inbox
// count `.bsU`. `readGmailPage` goes to the page as source text: self-contained.
import type { SiteLook } from '../site-look'
import type { SocialPage, SocialTool } from './social-types'

export function readGmailPage(doc: Document): SocialPage {
  const folds: SocialPage['folds'] = []
  // Ads at the top of Promotions and Social: a mail row with an "Ad" label. Not seen live (the
  // account had none on 2026-12-19); the label is matched in English.
  for (const row of doc.querySelectorAll('div[role="main"] tr.zA')) {
    const label = Array.from(row.querySelectorAll('span')).find((span) =>
      /^(Ad|Sponsored)$/.test(span.textContent?.trim() ?? '')
    )
    if (label && row instanceof HTMLElement) {
      folds.push({ box: row, kind: 'ad', name: '' })
    }
  }
  return { folds, thread: [], home: false, following: null }
}

/** Gmail's own look stays; the calm layout, the mail's text size and the tools' marks. */
export function gmailCss(look: SiteLook, tools: Record<SocialTool, boolean>): string {
  const rules = [
    `.a3s { font-size: ${look.size}px !important; line-height: 1.6 !important; }`,
    `[data-forca-s-line="tracker"] { color: #137333 !important; opacity: 0.9; padding: 2px 0 6px !important; }`,
    `div[role="main"][data-forca-g-wait] > :not([data-forca-s-line]) { visibility: hidden !important; }`,
    `div[role="main"][data-forca-g-wait] { position: relative; }`,
    `[data-forca-s-line="inbox-waits"] { position: absolute; top: 120px; left: 0; right: 0; z-index: 2; flex-direction: column; align-items: center !important; justify-content: center; gap: 8px !important; font-size: 15px !important; opacity: 0.8; }`
  ]
  if (tools.layout) {
    rules.push(
      // The right side panel (Calendar, Keep, Tasks) and the Gemini buttons.
      `div.bAw:has(> div[role="complementary"]) { display: none !important; }`,
      `header [aria-label*="Gemini"] { display: none !important; }`,
      // The Gemini sparkle in the header (no label; its own short class names).
      `header div.bGJ:has(div.jh57Oe) { display: none !important; }`,
      // Section headings (Labels) would show cut off in the folded menu.
      `div[role="navigation"].aeN:not(:hover) :is(h2.aWk, div.aAw) { visibility: hidden !important; }`,
      // The left menu folds to its icons and opens over the mail on hover. Its box also holds
      // the mail column, so only the menu narrows; on hover a negative margin keeps its place.
      `div[role="navigation"].aeN { width: 56px !important; min-width: 0 !important; flex: none !important; overflow: hidden !important; position: relative; z-index: 4; transition: width 120ms ease, margin 120ms ease; background: var(--gm3-sys-color-surface-container-low, #f6f8fc); }`,
      `div[role="navigation"].aeN:hover { width: 256px !important; margin-right: -200px !important; overflow-y: auto !important; box-shadow: 6px 0 18px rgb(0 0 0 / 0.14); }`,
      // The open mail reads in a column.
      `.a3s { max-width: 76ch; }`
    )
  }
  return rules.join('\n')
}
