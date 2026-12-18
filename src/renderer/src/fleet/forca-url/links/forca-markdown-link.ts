// Forca fork (FOR-426): forca:// links in chats, memory notes and task text (CommentMarkdown) stay
// links and go through the router when clicked (fleet/plans/forca-urls.md, phase 2).
import {
  isForcaSchemeUrl,
  parseForcaUrl
} from '../../../../../shared/fleet/forca-url/forca-url-parse'

/** react-markdown drops unknown schemes; keep a forca:// href that names a place. */
export function keepsForcaHref(value: string): boolean {
  return isForcaSchemeUrl(value) && parseForcaUrl(value) !== null
}

/** True when the click was a forca:// link and the router took it. */
export function openForcaLinkClick(
  event: Pick<React.MouseEvent<HTMLElement>, 'preventDefault'>,
  href: string | undefined
): boolean {
  if (!href || !isForcaSchemeUrl(href)) {
    return false
  }
  event.preventDefault()
  // Why: loaded on click, so every Markdown view does not carry the router and its openers.
  void import('../navigate-forca-url').then(({ navigateForcaUrl }) => navigateForcaUrl(href))
  return true
}
