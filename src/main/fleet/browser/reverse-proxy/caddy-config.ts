import {
  loopbackTargetPort,
  walkDirectives,
  type ConfigDirective,
  type ProxyRule
} from './proxy-rules'

// Forca fork (LOCAL-255): reads a Caddyfile into site rules, for the dev badge on pages a local
// Caddy serves. Pure: the caller reads the file. `import` and single-site files without braces
// are not followed.

function lineTokens(line: string): string[] {
  const tokens: string[] = []
  const pattern = /"((?:[^"\\]|\\.)*)"|`([^`]*)`|(\S+)/g
  for (const match of line.matchAll(pattern)) {
    const word = match[3]
    if (word?.startsWith('#')) {
      break
    }
    tokens.push(match[1] ?? match[2] ?? word ?? '')
  }
  return tokens
}

/** Caddyfile text as a tree: a line ending in `{` opens a block, a lone `}` closes it. */
export function parseCaddyfile(text: string): ConfigDirective[] {
  const root: ConfigDirective[] = []
  const stack: ConfigDirective[][] = [root]
  for (const line of text.split('\n')) {
    const tokens = lineTokens(line)
    const current = stack.at(-1) ?? root
    if (tokens.length === 0) {
      continue
    }
    if (tokens.length === 1 && tokens[0] === '}') {
      if (stack.length > 1) {
        stack.pop()
      }
      continue
    }
    const opens = tokens.at(-1) === '{'
    const words = opens ? tokens.slice(0, -1) : tokens
    const [name = '', ...args] = words
    const directive: ConfigDirective = { name, args, block: opens ? [] : null }
    current.push(directive)
    if (directive.block) {
      stack.push(directive.block)
    }
  }
  return root
}

type SiteAddress = { host: string | null; ports: number[] }

/** `admin.app.local`, `https://x.local:8443`, `:8080`, `[::1]:8080`. Null for unusable ones. */
function siteAddress(address: string): SiteAddress | null {
  const scheme = /^(https?):\/\//i.exec(address)?.[1]?.toLowerCase()
  const rest = address.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? ''
  const match = /^(\[[^\]]*\]|[^:]*)(?::(\d{1,5}))?$/.exec(rest)
  if (!match) {
    return null
  }
  const host = (match[1] ?? '').toLowerCase()
  const ports = match[2]
    ? [Number(match[2])]
    : scheme === 'http'
      ? [80]
      : scheme === 'https'
        ? [443]
        : [443, 80]
  return { host: host || null, ports }
}

// A route matcher (`/api/*`, `@name`, `*`) comes before the upstreams.
function isMatcher(arg: string): boolean {
  return arg.startsWith('/') || arg.startsWith('@') || arg === '*'
}

function proxyPort(directive: ConfigDirective): number | null {
  const args = directive.args.filter((arg) => !isMatcher(arg))
  const fromBlock = (directive.block ?? [])
    .filter((child) => child.name === 'to')
    .flatMap((child) => child.args)
  for (const target of [...args, ...fromBlock]) {
    const port = loopbackTargetPort(target)
    if (port !== null) {
      return port
    }
  }
  return null
}

/** The site's `reverse_proxy`, preferring one with no path matcher (the whole site). */
function siteUpstreamPort(block: readonly ConfigDirective[]): number | null {
  const proxies = [...walkDirectives(block)].filter(
    (directive) => directive.name === 'reverse_proxy'
  )
  const whole = proxies.find((directive) => {
    const first = directive.args[0] ?? ''
    return !isMatcher(first) || first === '*' || first === '/*'
  })
  const chosen = whole ?? proxies[0]
  return chosen ? proxyPort(chosen) : null
}

/** The site rules of a Caddyfile. Global options and `(snippets)` are skipped. */
export function caddyRules(file: string, text: string): ProxyRule[] {
  const rules: ProxyRule[] = []
  for (const site of parseCaddyfile(text)) {
    if (!site.block || !site.name || site.name.startsWith('(')) {
      continue
    }
    const addresses = [site.name, ...site.args]
      .join(' ')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(siteAddress)
      .filter((address) => address !== null)
    if (addresses.length === 0) {
      continue
    }
    const upstreamPort = siteUpstreamPort(site.block)
    const anyHost = addresses.some((address) => address.host === null)
    rules.push({
      names: anyHost ? [] : addresses.flatMap((address) => (address.host ? [address.host] : [])),
      ports: [...new Set(addresses.flatMap((address) => address.ports))],
      defaultServer: false,
      upstreamPort,
      file
    })
  }
  return rules
}
