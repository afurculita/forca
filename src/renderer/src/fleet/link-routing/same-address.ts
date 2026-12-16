/**
 * Forca fork (fleet/plans/link-routing.md, step 1): is a link already open, or printed by an
 * agent? Pure helpers; `route-link.ts` feeds them the store.
 */

/** A link's address without its `#part` and trailing slash, host in lower case. Null when not a URL. */
export function addressKey(href: string): string | null {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null
  }
  url.hash = ''
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : ''
  return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`
}

export type OpenTab = { worktreeId: string; tabId: string; url: string; createdAt: number }

/**
 * The open tab showing this address. The workspace on screen wins, then the newest tab, so a
 * link opened twice goes to the copy you are most likely to mean.
 */
export function findOpenTab(
  href: string,
  tabs: readonly OpenTab[],
  activeWorktreeId: string | null
): OpenTab | null {
  const key = addressKey(href)
  if (!key) {
    return null
  }
  const matches = tabs.filter((tab) => addressKey(tab.url) === key)
  return (
    matches.find((tab) => tab.worktreeId === activeWorktreeId) ??
    [...matches].sort((a, b) => b.createdAt - a.createdAt)[0] ??
    null
  )
}

export type PrintedLink = { worktreeId: string; url: string; at: number }

/**
 * The workspace where an agent printed or opened this address, newest first. A local page
 * (`localhost:5173/some/page`) matches on its origin, since agents print only the server's root.
 */
export function findPrintedLink<T extends PrintedLink>(
  href: string,
  links: readonly T[],
  isLocalPage: boolean
): T | null {
  const key = addressKey(href)
  if (!key) {
    return null
  }
  const origin = isLocalPage ? new URL(href).origin : null
  const sameLink = (link: T): boolean => {
    if (addressKey(link.url) === key) {
      return true
    }
    try {
      return origin !== null && new URL(link.url).origin === origin
    } catch {
      return false
    }
  }
  return [...links].filter(sameLink).sort((a, b) => b.at - a.at)[0] ?? null
}
