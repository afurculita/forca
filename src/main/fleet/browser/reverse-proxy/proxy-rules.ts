// Forca fork (LOCAL-255): one site rule read from a local reverse proxy's config (nginx, Caddy),
// and how the proxy picks the rule for a request's host and port.

export type ProxyRule = {
  /**
   * Host names as written: exact, `*.x` / `.x` (leading wildcard), `x.*` (trailing wildcard) or
   * `~regex`. An empty list matches every host (a Caddy site like `:8080`).
   */
  names: string[]
  ports: number[]
  /** nginx `listen ... default_server`: serves hosts no other rule on its port names. */
  defaultServer: boolean
  /** The loopback port the rule forwards to; null when it serves files or forwards elsewhere. */
  upstreamPort: number | null
  file: string
}

/** A parsed config tree: `name args... ;` or `name args... { block }`. */
export type ConfigDirective = { name: string; args: string[]; block: ConfigDirective[] | null }

const LOOPBACK_HOSTS = new Set(['localhost', '::1', '0.0.0.0', '127.0.0.1'])

function isLoopbackHost(host: string): boolean {
  return LOOPBACK_HOSTS.has(host) || /^127(?:\.\d{1,3}){3}$/.test(host)
}

/**
 * The port of a loopback target such as `http://localhost:3010/`, `127.0.0.1:3010`, `[::1]:3010`
 * or Caddy's `:3010`. Null for other hosts, a missing port, or variables.
 */
export function loopbackTargetPort(target: string): number | null {
  if (target.includes('$') || target.includes('{')) {
    return null
  }
  const rest = target.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  const hostPort = rest.split('/')[0] ?? ''
  const match = /^(?:\[([^\]]*)\]|([^:]*)):(\d{1,5})$/.exec(hostPort)
  if (!match) {
    return null
  }
  const host = (match[1] ?? match[2] ?? '').toLowerCase()
  const port = Number(match[3])
  if ((host !== '' && !isLoopbackHost(host)) || port < 1 || port > 65_535) {
    return null
  }
  return port
}

/** The host part of a target without its port, e.g. `dev_app` in `http://dev_app/`. */
export function targetHostName(target: string): string {
  const rest = target.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  return (rest.split('/')[0] ?? '').toLowerCase()
}

type NameMatch = { rank: number; length: number }

// Lower rank wins, as in nginx: exact name, longest leading wildcard, longest trailing wildcard,
// then the first regex.
function matchName(name: string, host: string): NameMatch | null {
  const lower = name.toLowerCase()
  if (lower.startsWith('~')) {
    try {
      const source = lower.slice(1).replace(/\(\?P</g, '(?<')
      return new RegExp(source, 'i').test(host) ? { rank: 3, length: 0 } : null
    } catch {
      return null
    }
  }
  if (lower === host) {
    return { rank: 0, length: lower.length }
  }
  if (lower.startsWith('*.') || lower.startsWith('.')) {
    const suffix = lower.startsWith('*') ? lower.slice(1) : lower
    const hit = host.endsWith(suffix) || (lower.startsWith('.') && host === lower.slice(1))
    return hit ? { rank: 1, length: suffix.length } : null
  }
  if (lower.endsWith('.*')) {
    const prefix = lower.slice(0, -1)
    return host.startsWith(prefix) ? { rank: 2, length: prefix.length } : null
  }
  return null
}

function bestMatch(rule: ProxyRule, host: string): NameMatch | null {
  if (rule.names.length === 0) {
    return { rank: 4, length: 0 }
  }
  let best: NameMatch | null = null
  for (const name of rule.names) {
    const match = matchName(name, host)
    if (
      match &&
      (!best || match.rank < best.rank || (match.rank === best.rank && match.length > best.length))
    ) {
      best = match
    }
  }
  return best
}

/**
 * The rule the proxy uses for `host:port`. With `fallback`, nginx's: a host no rule names goes to
 * the port's `default_server`, else to the port's first server.
 */
export function pickProxyRule(
  rules: readonly ProxyRule[],
  host: string,
  port: number,
  fallback: boolean
): ProxyRule | null {
  const onPort = rules.filter((rule) => rule.ports.includes(port))
  const lowerHost = host.toLowerCase()
  let picked: { rule: ProxyRule; match: NameMatch } | null = null
  for (const rule of onPort) {
    const match = bestMatch(rule, lowerHost)
    if (
      match &&
      (!picked ||
        match.rank < picked.match.rank ||
        (match.rank === picked.match.rank && match.length > picked.match.length))
    ) {
      picked = { rule, match }
    }
  }
  if (picked) {
    return picked.rule
  }
  if (!fallback) {
    return null
  }
  return onPort.find((rule) => rule.defaultServer) ?? onPort[0] ?? null
}

/** Every directive in the tree, depth first, skipping blocks named in `skip`. */
export function* walkDirectives(
  directives: readonly ConfigDirective[],
  skip: ReadonlySet<string> = new Set()
): Generator<ConfigDirective> {
  for (const directive of directives) {
    yield directive
    if (directive.block && !skip.has(directive.name)) {
      yield* walkDirectives(directive.block, skip)
    }
  }
}
