// Forca fork (LOCAL-282): share a local server on the internet through a Cloudflare quick tunnel
// (`cloudflared tunnel --url ...`). No Cloudflare account; the link ends at a set time.

export const FLEET_PUBLIC_LINK_CHANNELS = {
  list: 'fleet:publicLink:list',
  findTool: 'fleet:publicLink:findTool',
  start: 'fleet:publicLink:start',
  stop: 'fleet:publicLink:stop',
  changed: 'fleet:publicLink:changed'
} as const

/** Choices for how long a link stays up, in minutes. */
export const PUBLIC_LINK_MINUTES = [30, 60, 240] as const
export const DEFAULT_PUBLIC_LINK_MINUTES = 60

export type FleetPublicLink = {
  port: number
  /** 'starting' until cloudflared prints the link. */
  status: 'starting' | 'up'
  /** `https://<words>.trycloudflare.com`, or null while starting. */
  url: string | null
  /** When Forca stops the tunnel on its own (epoch ms). */
  expiresAt: number
}

export type FleetPublicLinkStart = {
  port: number
  protocol: 'http' | 'https'
  minutes: number
}

export type FleetPublicLinkStartResult =
  | { ok: true; url: string }
  /** `missing`: cloudflared is not installed. `failed`: it ran but gave no link. */
  | { ok: false; reason: 'missing' | 'failed' | 'invalid'; detail?: string }

export type FleetPublicLinkApi = {
  /** Tunnels running now, one per port. */
  list: () => Promise<FleetPublicLink[]>
  /** Whether cloudflared is installed on this computer. */
  findTool: () => Promise<boolean>
  /** Starts a tunnel for the port, or returns the one already running. */
  start: (request: FleetPublicLinkStart) => Promise<FleetPublicLinkStartResult>
  stop: (port: number) => Promise<void>
  /** Called with every running tunnel after any change. Returns unsubscribe. */
  onChanged: (listener: (links: FleetPublicLink[]) => void) => () => void
}

export const INSTALL_CLOUDFLARED_COMMAND = 'brew install cloudflared'

// Quick tunnel names are several words joined by dashes; `api.trycloudflare.com` (in error
// lines) has none, so it never matches.
const TUNNEL_URL = /https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/i

/** The public link in a chunk of cloudflared's log, or null. */
export function parseTunnelUrl(text: string): string | null {
  const match = TUNNEL_URL.exec(text)
  return match ? match[0].toLowerCase() : null
}

function validPort(port: number): boolean {
  return Number.isInteger(port) && port > 0 && port < 65_536
}

/** A start request from the renderer, checked. Null when any part is wrong. */
export function readStartRequest(value: unknown): FleetPublicLinkStart | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const port: unknown = Reflect.get(value, 'port')
  const protocol: unknown = Reflect.get(value, 'protocol')
  const minutes: unknown = Reflect.get(value, 'minutes')
  if (typeof port !== 'number' || !validPort(port)) {
    return null
  }
  if (protocol !== 'http' && protocol !== 'https') {
    return null
  }
  const allowed = PUBLIC_LINK_MINUTES.find((choice) => choice === minutes)
  return allowed ? { port, protocol, minutes: allowed } : null
}

/**
 * Arguments for a quick tunnel to the local server. The Host header is rewritten to
 * `localhost:<port>`, so dev servers that only accept their own host name (Vite, webpack)
 * still answer. A short grace period lets Stop end it at once.
 */
export function cloudflaredArgs(port: number, protocol: 'http' | 'https'): string[] {
  const args = [
    'tunnel',
    '--no-autoupdate',
    '--grace-period',
    '1s',
    '--url',
    `${protocol}://localhost:${port}`,
    '--http-host-header',
    `localhost:${port}`
  ]
  // A dev server's https certificate is self-signed; the tunnel must accept it.
  return protocol === 'https' ? [...args, '--no-tls-verify'] : args
}

/** The last line of cloudflared's log that reads like an error, to show when it fails. */
export function lastErrorLine(log: string): string | null {
  const lines = log
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /\b(ERR|error|failed)\b/i.test(line))
  const last = lines.at(-1)
  return last ? last.replace(/^\S+\s+(ERR|INF|WRN)\s+/, '').slice(0, 200) : null
}
