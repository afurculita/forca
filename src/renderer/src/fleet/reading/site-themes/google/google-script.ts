// Forca fork: builds the Google Search page script (fleet/plans/essential-sites.md, step 3,
// LOCAL-397) and reads the messages it sends back.
import { googleInGuest } from './google-guest'
import { findGoogleResults } from './google-results'
import { GOOGLE_MESSAGE_PREFIX, type GoogleMessage, type GoogleOptions } from './google-guest-types'

export function googleScript(options: GoogleOptions): string {
  return `(function () {
try { return (${googleInGuest.toString()})(document, ${JSON.stringify(options)}, ${findGoogleResults.toString()}) } catch (error) { return 0 }
})()`
}

const SITE = /^[a-z0-9.-]+\.[a-z]{2,}$/

/** The message a console line carries, or null when the line is not one or is malformed. */
export function readGoogleMessage(line: string): GoogleMessage | null {
  if (!line.startsWith(GOOGLE_MESSAGE_PREFIX)) {
    return null
  }
  let value: unknown
  try {
    value = JSON.parse(line.slice(GOOGLE_MESSAGE_PREFIX.length))
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const record: Record<string, unknown> = { ...value }
  const { type, url, site } = record
  if ((type === 'background' || type === 'peek') && typeof url === 'string') {
    return /^https?:\/\//i.test(url) ? { type, url } : null
  }
  if (type === 'peek-close' || type === 'peek-keep') {
    return { type }
  }
  if ((type === 'hide' || type === 'unhide') && typeof site === 'string') {
    return SITE.test(site) ? { type, site } : null
  }
  return null
}
