// Forca fork: what the website filter's HTTP and SOCKS5 sides share: the token, the site check,
// the address guard and the dial (fleet/plans/agent-rules-sandbox.md, phase 2, step 5).
import { connect as netConnect, type Socket } from 'node:net'
import type { AgentNetworkDecision } from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { normalizeAgentNetworkHost } from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { AgentNetworkAddressRefused, safeAgentNetworkAddress } from './agent-network-address-guard'

/** Answers a health check, so a Forca process knows the port is served by another one. */
export const AGENT_NETWORK_PROXY_HEALTH_PATH = '/forca-agent-network-proxy'
export const AGENT_NETWORK_PROXY_HEALTH_HEADER = 'x-forca-agent-network-proxy'

export type AgentNetworkSession = {
  sessionId: string | null
  cwd: string | null
  agent: string | null
}

export type BlockReason = AgentNetworkDecision | 'local-address'

export type AgentNetworkProxyDeps = {
  /** The session a token names, or null for an unknown token. */
  session: (token: string) => Promise<AgentNetworkSession | null>
  /** Whether the session may reach `host` by name. */
  decide: (session: AgentNetworkSession, host: string) => Promise<AgentNetworkDecision>
  onBlocked: (session: AgentNetworkSession, host: string, reason: BlockReason) => void
  /** The address to dial for an allowed host; tests replace the address guard. */
  addressFor?: (host: string) => Promise<string>
}

const DIAL_TIMEOUT_MS = 30_000
export const HOP_HEADERS = new Set([
  'proxy-authorization',
  'proxy-connection',
  'connection',
  'keep-alive',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade'
])

export function errorHeader(reason: BlockReason): string {
  switch (reason) {
    case 'denied-by-rule':
      return 'blocked-by-denylist'
    case 'local-address':
      return 'blocked-by-local-address'
    case 'allow':
    case 'not-allowed':
      return 'blocked-by-allowlist'
  }
}

export function blockedText(host: string, reason: BlockReason): string {
  return reason === 'local-address'
    ? `Forca's sandbox blocked ${host}: it resolves to this computer or a metadata address.\n`
    : `Forca's sandbox blocked ${host}: it is not on this agent's website list. Allow it from the chat or in Settings > Agents.\n`
}

/** The token in a `Proxy-Authorization: Basic` header (the proxy URL's user name). */
export function tokenFromProxyAuthorization(header: string | undefined): string | null {
  const match = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(header ?? '')
  if (!match?.[1]) {
    return null
  }
  const decoded = Buffer.from(match[1], 'base64').toString('utf8')
  const user = decoded.split(':')[0] ?? ''
  return user || null
}

export const validPort = (port: number): boolean =>
  Number.isInteger(port) && port > 0 && port < 65536

export type Check =
  | { ok: true; session: AgentNetworkSession; address: string }
  | { ok: false; status: 407 }
  | { ok: false; status: 403; reason: BlockReason }

export async function check(
  deps: AgentNetworkProxyDeps,
  token: string | null,
  rawHost: string
): Promise<Check> {
  const session = token ? await deps.session(token) : null
  if (!session) {
    return { ok: false, status: 407 }
  }
  const host = normalizeAgentNetworkHost(rawHost)
  const decision = await deps.decide(session, host)
  if (decision !== 'allow') {
    deps.onBlocked(session, host, decision)
    return { ok: false, status: 403, reason: decision }
  }
  try {
    const addressFor = deps.addressFor ?? ((name: string) => safeAgentNetworkAddress(name))
    return { ok: true, session, address: await addressFor(host) }
  } catch (error) {
    if (error instanceof AgentNetworkAddressRefused) {
      deps.onBlocked(session, host, 'local-address')
      return { ok: false, status: 403, reason: 'local-address' }
    }
    throw error
  }
}

export function dial(address: string, port: number): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const upstream = netConnect({ host: address, port })
    upstream.setTimeout(DIAL_TIMEOUT_MS, () => upstream.destroy(new Error('connect timed out')))
    upstream.once('connect', () => {
      upstream.setTimeout(0)
      upstream.off('error', reject)
      resolve(upstream)
    })
    upstream.once('error', reject)
  })
}

export function pipeBoth(client: Socket, upstream: Socket): void {
  client.on('error', () => upstream.destroy())
  upstream.on('error', () => client.destroy())
  client.on('close', () => upstream.destroy())
  upstream.on('close', () => client.destroy())
  client.pipe(upstream)
  upstream.pipe(client)
}
