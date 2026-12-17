import { session } from 'electron'
import type { LinkProfileCandidate } from '../../../shared/fleet/link-routing'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "which profile is signed in"): which browser
 * profiles and containers would send sign-in cookies to an address. Cookies that only count
 * visits (analytics, consent banners, bot checks) do not mean you are signed in.
 */

const NOT_SIGN_IN =
  /^(_ga|_gid|_gat|_gcl|__utm|_fbp|_fbc|_hj|ajs_|mp_|amplitude|_clck|_clsk|_uet|_pk_|_dd_s|optimizely|optanon|cookieconsent|cookie_consent|__cf_bm|_cfuvid|cf_clearance|__stripe_mid|__stripe_sid|nid$|1p_jar|aec$|_octo|logged_in$)/i

// More profiles than anyone keeps; a bound on the cookie reads one link starts.
const MAX_CANDIDATES = 40

export function looksSignedIn(cookieNames: readonly string[]): boolean {
  return cookieNames.some((name) => !NOT_SIGN_IN.test(name))
}

export async function signedInProfiles(
  url: string,
  candidates: readonly LinkProfileCandidate[]
): Promise<string[]> {
  if (!/^https?:\/\//.test(url)) {
    return []
  }
  const found = await Promise.all(
    candidates.slice(0, MAX_CANDIDATES).map(async (candidate) => {
      // Only saved profiles: an in-memory partition has nothing from before.
      if (!candidate.partition.startsWith('persist:')) {
        return null
      }
      try {
        const cookies = await session.fromPartition(candidate.partition).cookies.get({ url })
        return looksSignedIn(cookies.map((cookie) => cookie.name)) ? candidate.id : null
      } catch {
        return null
      }
    })
  )
  return found.filter((id): id is string => id !== null)
}
