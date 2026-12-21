// Forca fork (FOR-427): a forca:// address typed or pasted in the Start box or a browser address
// bar goes to its place in Forca (fleet/plans/forca-urls.md, phase 6). It is handed to the router
// before any web address handling, so it never reaches a webview or a web search.
import {
  isForcaSchemeUrl,
  parseForcaUrl
} from '../../../../../shared/fleet/forca-url/forca-url-parse'

/**
 * `files`: a local file:// link counts too, so the Start box opens a copied file link in the
 * editor (FOR-433). The address bar leaves it off: there, a file:// address shows the file as a page.
 */
export type TypedAddressOptions = { files?: boolean }

function isLocalFileLink(text: string): boolean {
  return /^file:\/\//i.test(text) && parseForcaUrl(text)?.kind === 'file'
}

/** The address when the whole text is one forca:// address (or file:// link); else null. */
export function typedForcaAddress(text: string, options: TypedAddressOptions = {}): string | null {
  const trimmed = text.trim()
  if (!trimmed || /\s/.test(trimmed)) {
    return null
  }
  return isForcaSchemeUrl(trimmed) || (options.files === true && isLocalFileLink(trimmed))
    ? trimmed
    : null
}

/** True when the typed address names a place Forca can open. */
export function isForcaPlaceAddress(url: string): boolean {
  return parseForcaUrl(url) !== null
}

/**
 * Sends typed text to the router when it is a forca:// address. True when it was one, so the
 * caller stops there; an address that names no place shows the router's short note.
 */
export function goToTypedForcaAddress(text: string, options: TypedAddressOptions = {}): boolean {
  const url = typedForcaAddress(text, options)
  if (!url) {
    return false
  }
  // Why: loaded on use, so the address bar does not carry the router and its openers.
  void import('../navigate-forca-url').then(({ navigateForcaUrl }) => navigateForcaUrl(url))
  return true
}
