// Forca fork (FOR-426): a forca:// link clicked in a Forca window that nothing in the window took
// (a plain link) reaches main as a navigation or window.open; it goes to the router instead of
// being dropped. Web pages in tabs are guests with their own rules and never get here.
import { startsWithForcaScheme } from '../../../shared/fleet/forca-url/forca-url-ipc'

/** True when the URL was a forca:// link, now on its way to the window's router. */
export function openForcaLinkFromWindow(url: string): boolean {
  if (!startsWithForcaScheme(url)) {
    return false
  }
  void import('./forca-url-open').then(({ openForcaUrlInApp }) => openForcaUrlInApp(url))
  return true
}
