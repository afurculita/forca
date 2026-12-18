// Forca fork (FOR-428): a browser tab whose address is a forca:// page shows that Forca page over
// its blank webview, like the New Browser Tab page (fleet/plans/forca-urls.md, "Pages as tabs").
// The tab gets the address bar, a sidebar row and a place in rooms and splits for free.
import { translate } from '@/i18n/i18n'
import { isBlankBrowserUrl } from '../../../../../shared/browser/browser-blank-page'
import {
  isForcaSchemeUrl,
  parseForcaUrl
} from '../../../../../shared/fleet/forca-url/forca-url-parse'

/** A Forca page a browser tab can show. Settings first; the other pages come in FOR-430. */
export type ForcaTabPage = { kind: 'settings'; page: string | null; section: string | null }

/** The Forca page a browser tab's address names, or null for web pages and other places. */
export function forcaTabPageOf(url: string): ForcaTabPage | null {
  if (!isForcaSchemeUrl(url)) {
    return null
  }
  const target = parseForcaUrl(url)
  return target?.kind === 'settings'
    ? { kind: 'settings', page: target.page, section: target.section }
    : null
}

/** The tab title for a Forca page, so the blank webview's "New Tab" never replaces it. */
export function forcaTabPageTitle(url: string): string | null {
  const page = forcaTabPageOf(url)
  if (!page) {
    return null
  }
  switch (page.kind) {
    case 'settings':
      return translate('fleet.forcaUrl.settingsTitle', 'Settings')
  }
}

/**
 * True when a blank address must not replace a Forca page tab's own: the blank webview under the
 * page reports `about:blank` or the blank data URL when it loads.
 */
export function keepsForcaPageAddress(
  currentUrl: string | null | undefined,
  nextUrl: string
): boolean {
  return Boolean(currentUrl && forcaTabPageOf(currentUrl)) && isBlankBrowserUrl(nextUrl)
}
