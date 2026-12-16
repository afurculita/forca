import {
  LOOPBACK_LOCALHOST_HOSTS,
  normalizeLocalhostHostname
} from '../workspace/ports/localhost-worktree-labels'

/**
 * Where a page counts as a local environment:
 * - `loopback`: 127.0.0.1, ::1, localhost and the like.
 * - `localhost-name`: `*.localhost`, which the browser always sends to this machine.
 * - `local-name`: `*.local`, a name on the local network. It may be this Mac (its own mDNS name,
 *   or a name in /etc/hosts) or another machine, so tying it to a server here needs a lookup.
 */
export type LocalPageKind = 'loopback' | 'localhost-name' | 'local-name'

export type LocalPageAddress = { host: string; port: number; kind: LocalPageKind }

function kindOf(hostname: string): LocalPageKind | null {
  if (LOOPBACK_LOCALHOST_HOSTS.has(hostname)) {
    return 'loopback'
  }
  if (hostname.endsWith('.localhost')) {
    return 'localhost-name'
  }
  return hostname.endsWith('.local') ? 'local-name' : null
}

/** The host and port of a local page, the port filled in from the scheme when the URL has none. */
export function localPageAddress(url: string): LocalPageAddress | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null
  }
  const host = normalizeLocalhostHostname(parsed.hostname)
  const kind = kindOf(host)
  if (!kind) {
    return null
  }
  const port = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80
  return { host, port, kind }
}

export function isLocalPageUrl(url: string): boolean {
  return localPageAddress(url) !== null
}
