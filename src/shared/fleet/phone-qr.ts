// Forca fork (LOCAL-281): a QR code that opens a local page on a phone on the same Wi-Fi. The
// address is this Mac's network IPv4 and the server's own port. A server that listens only on
// loopback cannot be reached from a phone, so the dialog says how to fix that instead.

/** Where a listener accepts connections from, read from the port scan's bind address. */
export type PhoneReach =
  | { kind: 'all' }
  | { kind: 'loopback' }
  /** Bound to one network address only: a phone must use that one. */
  | { kind: 'one'; host: string }

function bareHost(bindHost: string): string {
  return bindHost
    .trim()
    .replace(/^\[|\]$/g, '')
    .toLowerCase()
}

function isLoopback(host: string): boolean {
  return (
    host === 'localhost' || host === '::1' || host.startsWith('127.') || host === '::ffff:127.0.0.1'
  )
}

export function bindReach(bindHost: string): PhoneReach {
  const host = bareHost(bindHost)
  if (host === '' || host === '*' || host === '0.0.0.0' || host === '::') {
    return { kind: 'all' }
  }
  return isLoopback(host) ? { kind: 'loopback' } : { kind: 'one', host }
}

/** The best reach among all listeners on one port (a server may listen on IPv4 and IPv6). */
export function bestReach(bindHosts: readonly string[]): PhoneReach {
  const reaches = bindHosts.map(bindReach)
  return (
    reaches.find((reach) => reach.kind === 'all') ??
    reaches.find((reach) => reach.kind === 'one' && !reach.host.includes(':')) ??
    reaches.find((reach) => reach.kind === 'one') ?? { kind: 'loopback' }
  )
}

export type NetworkInterfaceEntry = {
  name: string
  address: string
  family: string | number
  internal: boolean
}

// VPN tunnels, VM and container bridges, and Apple's peer-to-peer links are not the Wi-Fi.
const NOT_LAN = /^(utun|ipsec|ppp|bridge|vmnet|vboxnet|docker|veth|awdl|llw|anpi|gif|stf|tun|tap)/

/** This computer's address on the local network: Wi-Fi (`en0`) first, then other `en*` ports. */
export function pickLanAddress(entries: readonly NetworkInterfaceEntry[]): string | null {
  const candidates = entries.filter(
    (entry) =>
      (entry.family === 'IPv4' || entry.family === 4) &&
      !entry.internal &&
      !entry.address.startsWith('169.254.') &&
      !NOT_LAN.test(entry.name)
  )
  const rank = (name: string): number => (name === 'en0' ? 0 : name.startsWith('en') ? 1 : 2)
  const best = candidates.toSorted((a, b) => rank(a.name) - rank(b.name))[0]
  return best?.address ?? null
}

/** `pageUrl` with its host and port swapped for `host`:`port`; path and query stay. */
export function phoneUrl(
  pageUrl: string,
  host: string,
  port: number,
  protocol: 'http' | 'https'
): string | null {
  let url: URL
  try {
    url = new URL(pageUrl)
  } catch {
    return null
  }
  const target = new URL(`${protocol}://${host.includes(':') ? `[${host}]` : host}:${port}`)
  target.pathname = url.pathname
  target.search = url.search
  target.hash = url.hash
  return target.href
}

const HOST_FLAGS: ReadonlyMap<string, (port: number) => string> = new Map(
  Object.entries({
    vite: () => 'vite --host',
    remix: () => 'remix vite:dev --host',
    next: () => 'next dev -H 0.0.0.0',
    astro: () => 'astro dev --host',
    nuxt: () => 'nuxi dev --host',
    storybook: () => 'storybook dev --host 0.0.0.0',
    docusaurus: () => 'docusaurus start --host 0.0.0.0',
    gatsby: () => 'gatsby develop -H 0.0.0.0',
    wrangler: () => 'wrangler dev --ip 0.0.0.0',
    webpack: () => 'webpack serve --host 0.0.0.0',
    parcel: () => 'parcel --host 0.0.0.0',
    angular: () => 'ng serve --host 0.0.0.0',
    hugo: () => 'hugo server --bind 0.0.0.0',
    jekyll: () => 'jekyll serve --host 0.0.0.0',
    rails: () => 'rails server -b 0.0.0.0',
    django: (port: number) => `python manage.py runserver 0.0.0.0:${port}`,
    flask: () => 'flask run --host 0.0.0.0',
    uvicorn: () => 'uvicorn main:app --host 0.0.0.0',
    gunicorn: (port: number) => `gunicorn -b 0.0.0.0:${port} app:app`,
    'python http': (port: number) => `python3 -m http.server ${port} --bind 0.0.0.0`,
    php: (port: number) => `php -S 0.0.0.0:${port}`
  })
)

/**
 * The command that starts a server of `kind` (the dev badge's label) listening on the network,
 * or null when the tool is not known. For a package script, the flag goes after `--`.
 */
export function listenOnNetworkCommand(kind: string, port: number): string | null {
  return HOST_FLAGS.get(kind)?.(port) ?? null
}
