// Forca fork: fetch a link the moment the mouse is pressed on it (fleet/plans/essential-sites.md,
// step 2, LOCAL-396). Chromium's speculation rules do the work: "conservative" fetches a same-site
// link on pointer down, "moderate" after a short hover. The click about 80 ms later then uses the
// fetched page. Pages that handle clicks in their own code (YouTube, X, GitHub) just ignore it.
// Checked in Electron 45 webviews with fleet/research/site-speed/press-check.mjs and press-rules.mjs.
import { essentialSiteFor } from './essential-sites'

/** A separate script world, so the page's own code never sees Forca's script. */
export const SPECULATION_RULES_WORLD_ID = 4741

// Links that act when opened are never fetched early: an early fetch would act even when the
// person drags away before letting go. Each pattern also matches any query and hash.
const RISKY_PATHS = [
  '/*logout*',
  '/*Logout*',
  '/*log-out*',
  '/*log_out*',
  '/*signout*',
  '/*SignOut*',
  '/*sign-out*',
  '/*sign_out*',
  '/*delete*',
  '/*remove*',
  '/*unsubscribe*',
  '/*vote*',
  '/hide*',
  '/flag*'
].map((path) => `${path}\\?*#*`)

/** The rules for a page, as the JSON a `<script type="speculationrules">` holds. Null off the web. */
export function speculationRulesFor(pageUrl: string): string | null {
  let protocol: string
  try {
    protocol = new URL(pageUrl).protocol
  } catch {
    return null
  }
  if (protocol !== 'https:' && protocol !== 'http:') {
    return null
  }
  const onHover = essentialSiteFor(pageUrl)?.hoverPrefetch === true
  return JSON.stringify({
    prefetch: [
      {
        source: 'document',
        where: {
          and: [
            // Links on the page's own site only, with any query and hash.
            { href_matches: '/*\\?*#*' },
            { not: { href_matches: RISKY_PATHS } },
            { not: { selector_matches: '[download]' } }
          ]
        },
        eagerness: onHover ? 'moderate' : 'conservative'
      }
    ]
  })
}

const SCRIPT_ID = 'forca-speculation-rules'

/** Code that adds the rules to the page once; nothing where the browser lacks speculation rules. */
export function speculationRulesScript(rules: string): string {
  return `(() => {
  if (document.getElementById(${JSON.stringify(SCRIPT_ID)})) return false
  if (!HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) return false
  const s = document.createElement('script')
  s.id = ${JSON.stringify(SCRIPT_ID)}
  s.type = 'speculationrules'
  s.textContent = ${JSON.stringify(rules)}
  ;(document.head || document.documentElement).append(s)
  return true
})()`
}
