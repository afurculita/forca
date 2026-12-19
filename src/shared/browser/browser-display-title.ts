import { redactKagiSessionToken } from './navigation/browser-url'
import { isBlankBrowserUrl, ORCA_BROWSER_BLANK_URL } from './browser-blank-page'

export function getBrowserDisplayTitle(title: string | null | undefined, url: string): string {
  if (
    // Forca fork (FOR-431): forca://newtab too.
    isBlankBrowserUrl(url) ||
    title === 'about:blank' ||
    title === ORCA_BROWSER_BLANK_URL
  ) {
    return 'New Tab'
  }
  return redactKagiSessionToken(title || url) || 'New Tab'
}
