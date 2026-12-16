// Forca fork: the scripts reading mode runs in a web page (fleet/plans/reading-mode.md, step 1).
// Mozilla Readability (Apache-2.0) goes in as source text. Each script is wrapped in a function
// whose `module` parameter is undefined, so Readability's `module.exports = ...` line never touches
// the page's own globals.
import readabilitySource from '@mozilla/readability/Readability.js?raw'
import readerableSource from '@mozilla/readability/Readability-readerable.js?raw'
import { extractReadingInGuest } from './reading-guest-extract'

/** True when the page probably has an article to read. Cheap: it does not parse the page. */
export const READERABLE_SCRIPT = `(function (module) {
${readerableSource}
;try { return isProbablyReaderable(document) === true } catch (error) { return false }
})(undefined)`

/** The article as plain data (see `extractReadingInGuest`), or null. */
export const EXTRACT_SCRIPT = `(function (module) {
${readabilitySource}
;try { return (${extractReadingInGuest.toString()})(Readability, document, window) } catch (error) { return null }
})(undefined)`

/** Scrolls the page to `y` px from its top. */
export function scrollPageScript(y: number): string {
  return `window.scrollTo(0, ${Math.max(0, Math.round(y))})`
}
