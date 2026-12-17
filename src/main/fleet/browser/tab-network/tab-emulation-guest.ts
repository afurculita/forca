import type { WebContents } from 'electron'
import {
  NO_TAB_EMULATION,
  acceptLanguage,
  isTabEmulationDefault,
  mediaFeatures,
  type MediaFeature,
  type TabEmulation
} from '../../../../shared/fleet/tab-emulation'

// Forca fork (LOCAL-279): a tab's color scheme, motion, contrast and language. Sent on the tab
// network's debugger lease. `Emulation.setEmulatedMedia` replaces every emulated feature, and
// Orca's per-site Appearance sends it too, so both build their list here and neither wipes the other.

const emulationByGuest = new WeakMap<WebContents, TabEmulation>()
const siteSchemeByGuest = new WeakMap<WebContents, string>()
/** The `navigator.languages` script added to new documents, to remove when the language goes. */
const languageScriptByGuest = new WeakMap<WebContents, string>()
const sentLocaleByGuest = new WeakMap<WebContents, string>()

/** Orca's per-site Appearance calls this with the scheme it wants; the tab's toggles join it. */
export function fleetEmulatedMediaFeatures(guest: WebContents, siteScheme: string): MediaFeature[] {
  siteSchemeByGuest.set(guest, siteScheme)
  return mediaFeatures(emulationByGuest.get(guest) ?? NO_TAB_EMULATION, siteScheme)
}

/** Overrides `navigator.language(s)` in the page; Chromium's locale override leaves them alone. */
function languageScript(locale: string): string {
  const list = JSON.stringify(
    acceptLanguage(locale)
      .split(',')
      .map((part) => part.split(';')[0])
  )
  return `(() => {
  const list = Object.freeze(${list})
  const proto = Object.getPrototypeOf(navigator)
  Object.defineProperty(proto, 'language', { get: () => list[0], configurable: true })
  Object.defineProperty(proto, 'languages', { get: () => list, configurable: true })
})()`
}

async function syncLanguageScript(
  guest: WebContents,
  locale: string | null,
  send: (method: string, params?: object) => Promise<unknown>
): Promise<void> {
  const previous = languageScriptByGuest.get(guest)
  if (previous) {
    languageScriptByGuest.delete(guest)
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: previous })
  }
  if (!locale) {
    return
  }
  // New-document scripts run only while the Page domain is on.
  await send('Page.enable')
  const added = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: languageScript(locale)
  })
  if (typeof added === 'object' && added !== null && 'identifier' in added) {
    const identifier = added.identifier
    if (typeof identifier === 'string') {
      languageScriptByGuest.set(guest, identifier)
    }
  }
}

/** True when the tab has ever had a toggle on, so turning them off must be sent. */
export function hasTabEmulation(guest: WebContents): boolean {
  return emulationByGuest.has(guest)
}

/**
 * Sends the tab's toggles. The language header itself rides on `Network.setExtraHTTPHeaders`
 * (see `languageHeader`); the page needs a reload to see a new language in its first request.
 */
export async function sendTabEmulation(
  guest: WebContents,
  emulation: TabEmulation,
  send: (method: string, params?: object) => Promise<unknown>
): Promise<void> {
  if (isTabEmulationDefault(emulation)) {
    emulationByGuest.delete(guest)
  } else {
    emulationByGuest.set(guest, emulation)
  }
  await send('Emulation.setEmulatedMedia', {
    features: mediaFeatures(emulation, siteSchemeByGuest.get(guest) ?? '')
  })
  const locale = emulation.locale
  if ((sentLocaleByGuest.get(guest) ?? null) !== locale) {
    await send('Emulation.setLocaleOverride', locale ? { locale } : {})
    await syncLanguageScript(guest, locale, send)
    if (locale) {
      sentLocaleByGuest.set(guest, locale)
    } else {
      sentLocaleByGuest.delete(guest)
    }
  }
}

/** The tab's `Accept-Language`, or nothing when it keeps the app's language. */
export function languageHeader(emulation: TabEmulation): Record<string, string> {
  return emulation.locale ? { 'Accept-Language': acceptLanguage(emulation.locale) } : {}
}

/** The debugger went away (DevTools took over, or the page closed): Chromium dropped it all. */
export function forgetTabEmulation(guest: WebContents): void {
  emulationByGuest.delete(guest)
  languageScriptByGuest.delete(guest)
  sentLocaleByGuest.delete(guest)
}
