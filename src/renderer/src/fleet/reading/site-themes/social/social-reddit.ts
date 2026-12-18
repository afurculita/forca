// Forca fork: what Forca knows about Reddit's page (fleet/plans/essential-sites.md, step 5,
// FOR-399). New Reddit (reddit.com) is built from shreddit-* elements; old Reddit (old.reddit.com)
// from .thing rows. Selectors read from the live site on 2026-12-18 (signed in). `readRedditPage`
// goes to the page as source text: self-contained, no imports or outside names.
import type { SocialPage, SocialTool } from './social-types'

export function readRedditPage(doc: Document): SocialPage {
  const folds: SocialPage['folds'] = []
  const seen = new Set<Element>()
  const add = (box: Element | null, kind: 'ad' | 'suggested', name: string): void => {
    if (box instanceof HTMLElement && !seen.has(box)) {
      seen.add(box)
      folds.push({ box, kind, name })
    }
  }
  // Promoted posts: new Reddit's shreddit-ad-post sits right in the feed; old Reddit marks the row.
  for (const ad of doc.querySelectorAll('shreddit-ad-post, #siteTable > .thing.promoted')) {
    add(ad, 'ad', '')
  }
  // Suggestions on home and other mixed feeds: a post from a community you have not joined (it
  // carries a Join button), and the "Suggested communities" box.
  for (const post of doc.querySelectorAll(
    'shreddit-post[view-context="AggregateFeed"]:has(shreddit-join-button)'
  )) {
    const source = post.getAttribute('recommendation-source') ?? ''
    if (!source.startsWith('subscribed')) {
      add(
        post.closest('article') ?? post,
        'suggested',
        post.getAttribute('subreddit-prefixed-name') ?? ''
      )
    }
  }
  for (const box of doc.querySelectorAll('in-feed-community-recommendations')) {
    add(box, 'suggested', '')
  }
  return { folds, thread: [], home: false, following: null }
}

/** Reddit's own look stays; these rules carry the Reddit tools (marks, lines, hidden nags). */
export function redditToolCss(tools: Record<SocialTool, boolean>): string {
  const rules = [
    `[data-forca-r-fold]:not([data-forca-r-open]) [data-forca-r-hide] { display: none !important; }`,
    `[data-forca-s-line="replies"] { grid-column: 1 / -1; padding: 2px 8px !important; opacity: 0.8; }`,
    `[data-forca-s-line="new-since"] { color: #d93900 !important; opacity: 1; padding: 6px 0 !important; }`,
    `[data-forca-r-focus] { box-shadow: inset 3px 0 0 #ff4500 !important; }`,
    `shreddit-comment[data-forca-r-new] > details > summary [slot="commentMeta"]::before, .thing[data-forca-r-new] > .entry .tagline::before {
  content: ''; display: inline-block; width: 7px; height: 7px; border-radius: 50%;
  background: #d93900; margin: 0 5px 0 0; align-self: center; vertical-align: 1px;
}`
  ]
  if (tools.hideAds) {
    rules.push(
      `:is(shreddit-comments-page-ad, shreddit-sidebar-ad, [slot="comments-page-ad"], #ad_main, .ad-container, .sponsorshipbox) { display: none !important; }`
    )
  }
  if (tools.hideNags) {
    // The app and sign-in prompts Reddit shows signed-out readers.
    rules.push(
      `:is(xpromo-app-selector, xpromo-pill, xpromo-nsfw-blocking-container, xpromo-untagged-content-blocking-modal, #xpromo-bottom-sheet, shreddit-async-loader[bundlename*="xpromo"], shreddit-async-loader[bundlename*="signup"], .listingsignupbar) { display: none !important; }`
    )
  }
  return rules.join('\n')
}
