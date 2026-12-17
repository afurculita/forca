import { readdir, readFile, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { FleetProxyRoute } from '../../../../shared/fleet/dev-server'
import { isLocalPageUrl } from '../../../../shared/fleet/local-pages'
import { caddyRules } from './caddy-config'
import { hasGlob, includeGlob, includePath, nginxIncludePatterns, nginxRules } from './nginx-config'
import { pickProxyRule, type ProxyRule } from './proxy-rules'

// Forca fork (LOCAL-255): finds the app server behind a local page that nginx or Caddy serves, by
// reading their config files. Read-only: it never writes, reloads or runs the proxy.

const MAX_FILES = 64
const MAX_FILE_BYTES = 1024 * 1024
// The config is checked for changes at most this often.
const RECHECK_MS = 2_000

declare global {
  // Why: e2e cannot run a root nginx; it points the reader at config files in a temp folder.
  var __forcaProxyConfigFiles: { nginx?: string[]; caddy?: string[] } | undefined
}

function isE2E(): boolean {
  return process.env.ORCA_E2E_HEADLESS === '1' || process.env.ORCA_E2E_HEADFUL === '1'
}

type ConfigEntry = { proxy: FleetProxyRoute['proxy']; file: string }

function configEntries(): ConfigEntry[] {
  const override = isE2E() ? globalThis.__forcaProxyConfigFiles : undefined
  if (override) {
    return [
      ...(override.nginx ?? []).map((file) => ({ proxy: 'nginx' as const, file })),
      ...(override.caddy ?? []).map((file) => ({ proxy: 'caddy' as const, file }))
    ]
  }
  if (process.platform === 'win32') {
    return []
  }
  const nginx =
    process.platform === 'linux'
      ? ['/etc/nginx/nginx.conf']
      : ['/opt/homebrew/etc/nginx/nginx.conf', '/usr/local/etc/nginx/nginx.conf']
  const caddy =
    process.platform === 'linux'
      ? ['/etc/caddy/Caddyfile']
      : ['/opt/homebrew/etc/Caddyfile', '/usr/local/etc/Caddyfile']
  return [
    ...nginx.map((file) => ({ proxy: 'nginx' as const, file })),
    ...caddy.map((file) => ({ proxy: 'caddy' as const, file }))
  ]
}

/** Modification times of every file and folder read, -1 for missing ones. */
type Stamps = Map<string, number>

async function mtime(target: string): Promise<number> {
  try {
    return (await stat(target)).mtimeMs
  } catch {
    return -1
  }
}

async function readSmallFile(file: string, stamps: Stamps): Promise<string | null> {
  try {
    const info = await stat(file)
    stamps.set(file, info.mtimeMs)
    return info.isFile() && info.size <= MAX_FILE_BYTES ? await readFile(file, 'utf8') : null
  } catch {
    stamps.set(file, -1)
    return null
  }
}

async function expandInclude(target: string, stamps: Stamps): Promise<string[]> {
  if (!hasGlob(target)) {
    return [target]
  }
  const folder = dirname(target)
  if (hasGlob(folder)) {
    return []
  }
  stamps.set(folder, await mtime(folder))
  const glob = includeGlob(target)
  const names = await readdir(folder).catch(() => [])
  return names
    .map((name) => join(folder, name))
    .filter((file) => glob.test(file))
    .sort()
}

async function loadNginx(entry: string, stamps: Stamps): Promise<ProxyRule[]> {
  const files = new Map<string, string>()
  const queue = [entry]
  const seen = new Set<string>()
  while (queue.length > 0 && seen.size < MAX_FILES) {
    const file = queue.shift() ?? ''
    if (seen.has(file)) {
      continue
    }
    seen.add(file)
    const text = await readSmallFile(file, stamps)
    if (text === null) {
      continue
    }
    files.set(file, text)
    for (const pattern of nginxIncludePatterns(text)) {
      queue.push(...(await expandInclude(includePath(pattern, dirname(entry)), stamps)))
    }
  }
  return files.has(entry) ? nginxRules(entry, files) : []
}

async function loadCaddy(entry: string, stamps: Stamps): Promise<ProxyRule[]> {
  const text = await readSmallFile(entry, stamps)
  return text === null ? [] : caddyRules(entry, text)
}

type Cached = { stamps: Stamps; rules: ProxyRule[]; checkedAt: number }
const cache = new Map<string, Cached>()

async function unchanged(cached: Cached): Promise<boolean> {
  const entries = [...cached.stamps]
  const now = await Promise.all(entries.map(([target]) => mtime(target)))
  return entries.every(([, before], index) => now[index] === before)
}

/** The entry's rules, read again only when one of its files or include folders changed. */
async function rulesFor(entry: ConfigEntry): Promise<ProxyRule[]> {
  const key = `${entry.proxy}:${entry.file}`
  const cached = cache.get(key)
  if (cached && Date.now() - cached.checkedAt < RECHECK_MS) {
    return cached.rules
  }
  if (cached && (await unchanged(cached))) {
    cached.checkedAt = Date.now()
    return cached.rules
  }
  const stamps: Stamps = new Map()
  const rules =
    entry.proxy === 'nginx'
      ? await loadNginx(entry.file, stamps)
      : await loadCaddy(entry.file, stamps)
  cache.set(key, { stamps, rules, checkedAt: Date.now() })
  return rules
}

/** The loopback app server nginx or Caddy forwards `host:port` to, or null. */
export async function readProxyRoute(host: string, port: number): Promise<FleetProxyRoute | null> {
  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65_535 ||
    !isLocalPageUrl(`http://${host.includes(':') ? `[${host}]` : host}/`)
  ) {
    return null
  }
  for (const entry of configEntries()) {
    const rule = pickProxyRule(await rulesFor(entry), host, port, entry.proxy === 'nginx')
    if (rule) {
      return rule.upstreamPort !== null && rule.upstreamPort !== port
        ? { port: rule.upstreamPort, proxy: entry.proxy, file: basename(rule.file) }
        : null
    }
  }
  return null
}
