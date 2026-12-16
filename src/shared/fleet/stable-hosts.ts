import { slugifyLocalhostWorktreeLabel } from '../workspace/ports/localhost-worktree-labels'

/**
 * Forca fork (LOCAL-258): each local workspace has a fixed name, `<worktree>.<repo>.forca.localhost`.
 * A small proxy in the main process answers it on one port and forwards to whatever port the
 * workspace's dev server uses right now. The browser sends every `*.localhost` name to this
 * machine by itself, so nothing changes outside Forca. Each name keeps its own cookies.
 *
 * LOCAL-259 adds https on the same names, on a second port, with Forca's own certificate. Only
 * Forca's browser tabs trust it; other browsers show their usual warning.
 */
export const STABLE_HOST_SUFFIX = '.forca.localhost'
/** F-O-R-C-A on a phone keypad. When another app holds it, the next free ones are tried. */
export const STABLE_HOST_PREFERRED_PORT = 36722
export const STABLE_HOST_PORT_TRIES = 10
/** The https proxy's first choice (LOCAL-259); ends in 443 like https itself. */
export const STABLE_HOST_HTTPS_PREFERRED_PORT = 36443

export type StableAddressScheme = 'http' | 'https'

export const FLEET_STABLE_HOST_CHANNELS = {
  resolve: 'fleet:stableHost:resolve',
  address: 'fleet:stableHost:address'
} as const

/** The workspace behind a stable name, and the port its server uses now (null: none runs). */
export type FleetStableHostTarget = {
  worktreeId: string
  worktreeName: string
  port: number | null
}

function trimSlashes(value: string): string {
  return value.replace(/[\\/]+$/, '')
}

function baseName(value: string): string {
  const parts = trimSlashes(value).split(/[\\/]/)
  return parts.at(-1) ?? value
}

/** `feat-login.forca.forca.localhost`. The repo's own folder is `main`. */
export function stableHostName(input: {
  repoName: string
  repoPath: string
  worktreePath: string
}): string {
  const isMain = trimSlashes(input.worktreePath) === trimSlashes(input.repoPath)
  const worktree = isMain ? 'main' : slugifyLocalhostWorktreeLabel(baseName(input.worktreePath))
  return `${worktree}.${slugifyLocalhostWorktreeLabel(input.repoName)}${STABLE_HOST_SUFFIX}`
}

/** True for `<worktree>.<repo>.forca.localhost` (any case, no port). */
export function isStableHostName(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (!host.endsWith(STABLE_HOST_SUFFIX)) {
    return false
  }
  const labels = host.slice(0, -STABLE_HOST_SUFFIX.length).split('.')
  return labels.length === 2 && labels.every((label) => /^[a-z0-9-]+$/.test(label))
}

/** The stable name of a page's URL, or null when the page is not on one. */
export function stableHostOfUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return isStableHostName(parsed.hostname) ? parsed.hostname.toLowerCase() : null
  } catch {
    return null
  }
}

/** The stable origin with the page's path, query and fragment kept, when a page is given. */
export function stableAddressFor(origin: string, pageUrl?: string | null): string {
  if (!pageUrl) {
    return `${origin}/`
  }
  try {
    const page = new URL(pageUrl)
    return `${origin}${page.pathname}${page.search}${page.hash}`
  } catch {
    return `${origin}/`
  }
}
