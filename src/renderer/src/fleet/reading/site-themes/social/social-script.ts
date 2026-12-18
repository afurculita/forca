// Forca fork: builds the Facebook, Instagram and X page script (fleet/plans/essential-sites.md,
// step 4, LOCAL-398) and reads the messages it sends back.
import { readFacebookPage } from './social-facebook'
import { socialInGuest } from './social-guest'
import { readInstagramPage } from './social-instagram'
import {
  SOCIAL_MESSAGE_PREFIX,
  type SocialMessage,
  type SocialOptions,
  type SocialSite
} from './social-types'
import { readXPage } from './social-x'

const READERS: Record<SocialSite, string> = {
  facebook: readFacebookPage.toString(),
  instagram: readInstagramPage.toString(),
  x: readXPage.toString()
}

export function socialScript(options: SocialOptions): string {
  return `(function () {
try { return (${socialInGuest.toString()})(document, ${JSON.stringify(options)}, ${READERS[options.site]}) } catch (error) { return 0 }
})()`
}

/** The message a console line carries, or null when the line is not one or is malformed. */
export function readSocialMessage(line: string): SocialMessage | null {
  if (!line.startsWith(SOCIAL_MESSAGE_PREFIX)) {
    return null
  }
  let value: unknown
  try {
    value = JSON.parse(line.slice(SOCIAL_MESSAGE_PREFIX.length))
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return null
  }
  const count = 'count' in value && typeof value.count === 'number' ? value.count : null
  const okCount = count !== null && Number.isInteger(count) && count >= 0 && count < 100_000
  if ((value.type === 'folded' || value.type === 'thread') && okCount) {
    return { type: value.type, count }
  }
  if (value.type === 'read-thread') {
    return { type: 'read-thread' }
  }
  return null
}
