// Forca fork: Reddit's address (fleet/plans/essential-sites.md, step 5, FOR-399). Opens the
// original thread instead of Reddit's machine translation (`?tl=ro`), and old or new Reddit as the
// person last chose. Old Reddit asks signed-out readers to sign in; then Forca goes back to the new
// site and remembers that. Runs once per address. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

type AddressWindow = Window & { __forcaRedditAddress?: string }

export const redditAddress: SocialPart = (doc, kit) => {
  const win: AddressWindow | null = doc.defaultView
  if (!win || win.__forcaRedditAddress === win.location.href) {
    return
  }
  const href = win.location.href
  win.__forcaRedditAddress = href
  const url = new URL(href)
  const old = url.hostname === 'old.reddit.com'
  const wantOld = kit.options.reddit?.old === true
  // Old Reddit's sign-in wall ("lor" = login required): back to the thread on the new site.
  if (
    old &&
    url.pathname.startsWith('/login') &&
    (url.searchParams.get('reason') ?? '').startsWith('lor')
  ) {
    kit.send({ type: 'reddit-site', old: 0 })
    let back = 'https://www.reddit.com/'
    try {
      const dest = new URL(url.searchParams.get('dest') ?? '', 'https://www.reddit.com')
      if (dest.hostname.endsWith('reddit.com')) {
        dest.hostname = 'www.reddit.com'
        back = dest.toString()
      }
    } catch {
      // A broken dest: the home page.
    }
    win.location.replace(back)
    return
  }
  if (old && !wantOld) {
    kit.send({ type: 'reddit-site', old: 1 })
  }
  let next = url
  if (kit.options.tools.originalLanguage && url.searchParams.has('tl')) {
    next = new URL(href)
    next.searchParams.delete('tl')
  }
  // Pages old Reddit cannot show (galleries, share links, chat, settings) stay on the new site.
  const newOnly =
    /^\/(gallery|media|poll|chat|settings|notifications|submit|answers|mod|reddit-pro)(\/|$)/.test(
      url.pathname
    ) || /^\/r\/[^/]+\/s\//.test(url.pathname)
  if (wantOld && !old && /^(www\.)?reddit\.com$/.test(url.hostname) && !newOnly) {
    next = new URL(next.toString())
    next.hostname = 'old.reddit.com'
  }
  if (next.toString() !== href) {
    win.location.replace(next.toString())
  }
}
