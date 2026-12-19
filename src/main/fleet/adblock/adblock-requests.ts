// Forca fork: decides each browser-tab request with Brave's engine, and counts what each page had
// blocked. Runs inside Forca's one onBeforeRequest (fleet/SEAMS.md, "Ad blocking").
import { getDomain } from 'tldts'
import {
  adblockHostOf,
  adblockOffSiteFor,
  adblockRequestType
} from '../../../shared/fleet/adblock/adblock-types'
import { adblockEngines } from './adblock-service'
import { gmailProxiedTracker } from '../../../shared/fleet/gmail/gmail-trackers'
import { readAdblockSettings } from './adblock-settings-store'

const countsByGuest = new Map<number, number>()
const countListeners = new Set<(webContentsId: number, count: number) => void>()

export function adblockCount(webContentsId: number): number {
  return countsByGuest.get(webContentsId) ?? 0
}

export function onAdblockCount(
  listener: (webContentsId: number, count: number) => void
): () => void {
  countListeners.add(listener)
  return () => countListeners.delete(listener)
}

function setCount(webContentsId: number, count: number): void {
  countsByGuest.set(webContentsId, count)
  for (const listener of countListeners) {
    listener(webContentsId, count)
  }
}

export function forgetAdblockCount(webContentsId: number): void {
  countsByGuest.delete(webContentsId)
}

/** The top page's address: the engine and the site switch go by the page, not the frame. */
function pageUrlOf(details: Electron.OnBeforeRequestListenerDetails): string {
  try {
    const top = details.frame?.top?.url
    if (top) {
      return top
    }
  } catch {
    // The frame is gone.
  }
  try {
    const url = details.webContents?.getURL()
    if (url) {
      return url
    }
  } catch {
    // The page is gone.
  }
  return details.referrer
}

/** The registrable domain (news.example for www.news.example); the host for localhost or an IP. */
function siteOf(url: string): string | null {
  return getDomain(url) ?? adblockHostOf(url)
}

/** Whether blocking is off on the page at this address (level off, or the site is switched off). */
export function adblockOffFor(pageUrl: string): boolean {
  const settings = readAdblockSettings()
  if (settings.level === 'off') {
    return true
  }
  const host = adblockHostOf(pageUrl)
  return host === null || adblockOffSiteFor(host, settings.offSites) !== null
}

/**
 * The address without its tracking parameters (utm_source, fbclid…), by the lists' removeparam
 * rules (AdGuard's URL tracking list). The same address when the switch or blocking is off for it.
 */
export function cleanAdblockLink(url: string): string {
  if (!/^https?:\/\/[^?#]*\?/i.test(url) || !readAdblockSettings().cleanLinks) {
    return url
  }
  const found = adblockEngines()
  if (!found || adblockOffFor(url)) {
    return url
  }
  let clean = url
  for (const engine of [found.all, found.others]) {
    try {
      const rewritten = engine.details(clean, clean, 'document', 'GET').rewritten_url
      if (typeof rewritten === 'string' && /^https?:\/\//i.test(rewritten)) {
        clean = rewritten
      }
    } catch {
      // An address the engine can't read stays as it is.
    }
  }
  return clean
}

function blockedResponse(answer: { redirect?: string | null } | null): Electron.CallbackResponse {
  // A redirect rule loads a harmless stand-in (an empty script, a 1×1 image), so pages don't break.
  return answer?.redirect?.startsWith('data:') ? { redirectURL: answer.redirect } : { cancel: true }
}

const BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

/** A cancel or a stand-in for a request the lists block; null lets it through. */
export function decideAdblockRequest(
  details: Electron.OnBeforeRequestListenerDetails
): Electron.CallbackResponse | null {
  const guestId = details.webContentsId
  if (details.resourceType === 'mainFrame') {
    // A new page starts with nothing blocked. The page itself is never blocked.
    if (guestId !== undefined && countsByGuest.has(guestId)) {
      setCount(guestId, 0)
    }
    // Like Brave, a page opened with tracking parameters loads at its clean address instead.
    const clean = details.method === 'GET' ? cleanAdblockLink(details.url) : details.url
    return clean === details.url ? null : { redirectURL: clean }
  }
  const found = adblockEngines()
  if (!found || guestId === undefined) {
    return null
  }
  const pageUrl = pageUrlOf(details)
  if (adblockOffFor(pageUrl)) {
    return null
  }
  // Read receipts in Gmail: its proxy keeps the tracker's address after "#", which the lists
  // never see (fleet/plans/essential-sites.md, step 6).
  if (details.resourceType === 'image' && pageUrl.startsWith('https://mail.google.com/')) {
    if (gmailProxiedTracker(details.url) !== null) {
      setCount(guestId, adblockCount(guestId) + 1)
      return { redirectURL: BLANK_GIF }
    }
  }
  const type = adblockRequestType(details.resourceType)
  const method = details.method ?? ''
  const pageSite = siteOf(pageUrl)
  const firstParty = pageSite !== null && siteOf(details.url) === pageSite
  // Standard spares the site's own requests from the lists Brave marks that way; Aggressive doesn't.
  const engines =
    firstParty && readAdblockSettings().level === 'standard'
      ? [found.all]
      : [found.others, found.all]
  for (const engine of engines) {
    let blocked = false
    try {
      blocked = engine.shouldBlock(details.url, pageUrl, type, method)
    } catch {
      // An address the engine can't read is let through.
    }
    if (blocked) {
      setCount(guestId, adblockCount(guestId) + 1)
      return blockedResponse(engine.details(details.url, pageUrl, type, method))
    }
  }
  return null
}
