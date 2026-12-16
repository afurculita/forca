import {
  normalizeLocalhostHostname,
  parseLoopbackUrlWithPort
} from '../../../../../shared/workspace/ports/localhost-worktree-labels'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'

/** The local server behind a page address, or null when the page is not served from this Mac. */
export function findDevServerPort(
  pageUrl: string,
  ports: readonly WorkspacePort[] | null | undefined
): WorkspacePort | null {
  const url = parseLoopbackUrlWithPort(pageUrl)
  if (!url || !ports) {
    return null
  }
  const portNumber = Number(url.port)
  // Forca's own listeners (the localhost-name proxy) are not the user's server.
  const matches = ports.filter(
    (port) => port.port === portNumber && port.processName !== 'Electron'
  )
  if (matches.length === 0) {
    return null
  }
  const host = normalizeLocalhostHostname(url.hostname)
  return (
    matches.find((port) => port.kind === 'workspace' && port.connectHost === host) ??
    matches.find((port) => port.kind === 'workspace') ??
    matches[0]
  )
}

/** `localhost:3000` for a loopback page with a port, else null. Keys the one quick scan per address. */
export function loopbackAddressKey(pageUrl: string): string | null {
  const url = parseLoopbackUrlWithPort(pageUrl)
  return url ? url.host : null
}

// First match wins, so specific tools come before the runtimes that run them.
const SERVER_KINDS: readonly [RegExp, string][] = [
  [/\bnext-server\b|\/next\/dist\/bin\/next\b|\bnext\s+(?:dev|start)\b/, 'next'],
  [/\bastro\b/, 'astro'],
  [/\bnuxt\b|\bnuxi\b/, 'nuxt'],
  [/\bremix\b/, 'remix'],
  [/\bstorybook\b/, 'storybook'],
  [/\bdocusaurus\b/, 'docusaurus'],
  [/\bgatsby\b/, 'gatsby'],
  [/\bexpo\b/, 'expo'],
  [/\bwrangler\b|\bworkerd\b/, 'wrangler'],
  [/\bvite\b/, 'vite'],
  [/\bwebpack\b/, 'webpack'],
  [/\bparcel\b/, 'parcel'],
  [/\bng\s+serve\b|@angular\/cli/, 'angular'],
  [/\bhugo\b/, 'hugo'],
  [/\bjekyll\b/, 'jekyll'],
  [/\brails\b|\bpuma\b/, 'rails'],
  [/manage\.py\s+runserver/, 'django'],
  [/\bflask\b/, 'flask'],
  [/\buvicorn\b/, 'uvicorn'],
  [/\bgunicorn\b/, 'gunicorn'],
  [/http\.server/, 'python http'],
  [/\bphp\b/, 'php'],
  [/\bbun\b/, 'bun'],
  [/\bdeno\b/, 'deno']
]

/** A short name for what kind of server it is: `vite`, `next`, `rails`. Falls back to the process name. */
export function serverKindLabel(
  commandLine: string | null | undefined,
  processName: string | null | undefined
): string {
  if (commandLine) {
    for (const [pattern, label] of SERVER_KINDS) {
      if (pattern.test(commandLine)) {
        return label
      }
    }
  }
  const name = processName?.split('/').pop()?.trim()
  return name || 'server'
}

/** How long a server has run, short: `40s`, `12m`, `2h 5m`, `3d`. */
export function formatUptime(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) {
    return `${seconds}s`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    const rest = minutes % 60
    return rest ? `${hours}h ${rest}m` : `${hours}h`
  }
  return `${Math.floor(hours / 24)}d`
}

/** The terminal tab that holds `ptyId`, and the workspace that tab is in. */
export function findTerminalTab(
  ptyId: string,
  ptyIdsByTabId: Readonly<Record<string, readonly string[]>>,
  tabsByWorktree: Readonly<Record<string, readonly { id: string }[]>>
): { worktreeId: string; tabId: string } | null {
  const tabId = Object.keys(ptyIdsByTabId).find((id) => ptyIdsByTabId[id]?.includes(ptyId))
  if (!tabId) {
    return null
  }
  const worktreeId = Object.keys(tabsByWorktree).find((id) =>
    tabsByWorktree[id]?.some((tab) => tab.id === tabId)
  )
  return worktreeId ? { worktreeId, tabId } : null
}
