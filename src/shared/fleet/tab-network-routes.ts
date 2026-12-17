// Forca fork (LOCAL-277): one tab's API switches. A request whose address starts with `from` goes
// to `to` instead, e.g. `https://api.example.com/v1/cart` → `http://localhost:8080/v1/cart`.
// The page still sees its own address; only this tab's requests change.

export type ApiRoute = { from: string; to: string }

export const MAX_API_ROUTES = 10

/**
 * An http(s) address prefix: scheme, host, port and path, without a trailing slash, query or
 * sign-in. `localhost:8080` reads as `http://localhost:8080`. Null when it is not one.
 */
export function routePrefix(value: string): string | null {
  const text = value.trim()
  if (!text) {
    return null
  }
  let url: URL
  try {
    url = new URL(text.includes('://') ? text : `http://${text}`)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null
  }
  if (url.username || url.password || url.search || url.hash) {
    return null
  }
  const path = url.pathname.replace(/\/+$/, '')
  return `${url.origin}${path}`
}

/** Routes from the renderer, normalized; null when any is not usable. */
export function parseApiRoutes(value: unknown): ApiRoute[] | null {
  if (!Array.isArray(value) || value.length > MAX_API_ROUTES) {
    return null
  }
  const routes: ApiRoute[] = []
  for (const item of value) {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('from' in item) ||
      !('to' in item) ||
      typeof item.from !== 'string' ||
      typeof item.to !== 'string'
    ) {
      return null
    }
    const from = routePrefix(item.from)
    const to = routePrefix(item.to)
    if (!from || !to || from === to) {
      return null
    }
    routes.push({ from, to })
  }
  return routes
}

function startsWithPrefix(url: string, prefix: string): boolean {
  if (!url.startsWith(prefix)) {
    return false
  }
  // `https://api.example.com` must not match `https://api.example.com.evil.test`.
  const next = url.charAt(prefix.length)
  return next === '' || next === '/' || next === '?' || next === '#'
}

/** Where `url` goes under `routes` (the longest matching `from` wins), or null when nowhere. */
export function rewriteUrl(url: string, routes: readonly ApiRoute[]): string | null {
  const route = routes
    .filter((candidate) => startsWithPrefix(url, candidate.from))
    .sort((a, b) => b.from.length - a.from.length)[0]
  return route ? `${route.to}${url.slice(route.from.length)}` : null
}

/** CDP Fetch `urlPattern` for a prefix: `*` and `?` are wildcards there, `\` escapes them. */
export function routeFetchPattern(prefix: string): string {
  return `${prefix.replace(/[\\*?]/g, (char) => `\\${char}`)}*`
}

/** `localhost:8080` for the address bar. */
export function routeTargetLabel(prefix: string): string {
  try {
    const url = new URL(prefix)
    return `${url.host}${url.pathname === '/' ? '' : url.pathname}`
  } catch {
    return prefix
  }
}
