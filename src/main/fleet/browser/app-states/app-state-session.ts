import type { Session, WebContents } from 'electron'
import {
  STORAGE_READ_SCRIPT,
  cookieAppliesToHost,
  parseSavedCookie,
  parseStorageDump,
  storageWriteScript,
  type FleetAppStateData,
  type FleetSavedCookie
} from '../../../../shared/fleet/app-states'
import { cookieSetDetails } from '../profile-cookie-copy'

// Forca fork (LOCAL-270): reads and writes one local origin's cookies and storage in a page's
// own session, so a profile or container tab keeps its state apart from the others.

// A world of our own: the page's scripts never see these reads and writes.
const STATE_WORLD_ID = 4723

export function hostOfOrigin(origin: string): string {
  return new URL(origin).hostname
}

/** The cookies the jar sends to `host`; ports do not split cookies, so every port shares them. */
export async function readHostCookies(sess: Session, host: string): Promise<FleetSavedCookie[]> {
  const cookies = await sess.cookies.get({})
  return cookies
    .filter((cookie) => cookieAppliesToHost(cookie, host))
    .map(parseSavedCookie)
    .filter((cookie) => cookie !== null)
}

export async function clearHostCookies(sess: Session, host: string): Promise<void> {
  for (const cookie of await readHostCookies(sess, host)) {
    // The address the cookie is sent to, so the jar finds exactly this one to remove.
    const url = cookieSetDetails(cookie, 0)?.url
    if (url) {
      await sess.cookies.remove(url, cookie.name).catch(() => undefined)
    }
  }
}

/** Writes saved cookies back; expired ones and ones Chromium refuses are skipped. */
export async function writeCookies(
  sess: Session,
  cookies: readonly FleetSavedCookie[],
  nowSeconds: number
): Promise<number> {
  let written = 0
  for (const cookie of cookies) {
    const details = cookieSetDetails(cookie, nowSeconds)
    if (!details) {
      continue
    }
    try {
      await sess.cookies.set(details)
      written += 1
    } catch {
      // For example SameSite=None without Secure.
    }
  }
  await sess.cookies.flushStore()
  return written
}

export async function readPageStorage(
  guest: WebContents
): Promise<Omit<FleetAppStateData, 'cookies'> | null> {
  try {
    return parseStorageDump(
      await guest.executeJavaScriptInIsolatedWorld(STATE_WORLD_ID, [{ code: STORAGE_READ_SCRIPT }])
    )
  } catch {
    return null
  }
}

export async function writePageStorage(
  guest: WebContents,
  data: Omit<FleetAppStateData, 'cookies'>
): Promise<boolean> {
  try {
    const done: unknown = await guest.executeJavaScriptInIsolatedWorld(STATE_WORLD_ID, [
      { code: storageWriteScript(data) }
    ])
    return done === true
  } catch {
    return false
  }
}
