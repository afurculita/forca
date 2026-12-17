import { localPageAddress } from '../../../../../shared/fleet/local-pages'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'

/**
 * The server on this Mac behind a local page (loopback, `*.localhost`, or a `*.local` name that
 * is this Mac), or null. `localNameIsThisMac` says whether a `.local` name resolves here; a
 * `.local` page on another machine must never match a server on this one.
 */
export function findDevServerPort(
  pageUrl: string,
  ports: readonly WorkspacePort[] | null | undefined,
  localNameIsThisMac = false
): WorkspacePort | null {
  const address = localPageAddress(pageUrl)
  if (!address || (address.kind === 'local-name' && !localNameIsThisMac)) {
    return null
  }
  return findServerOnPort(ports, address.port, address.host)
}

/** The user's server listening on `port` on this Mac, a workspace's first. */
export function findServerOnPort(
  ports: readonly WorkspacePort[] | null | undefined,
  port: number,
  host?: string
): WorkspacePort | null {
  // Forca's own listeners (the localhost-name proxy) are not the user's server.
  const matches = (ports ?? []).filter(
    (entry) => entry.port === port && entry.processName !== 'Electron'
  )
  if (matches.length === 0) {
    return null
  }
  return (
    matches.find((entry) => entry.kind === 'workspace' && entry.connectHost === host) ??
    matches.find((entry) => entry.kind === 'workspace') ??
    matches[0]
  )
}

/** `localhost:3000` for a local page. Keys the one quick scan per address. */
export function localAddressKey(pageUrl: string): string | null {
  const address = localPageAddress(pageUrl)
  return address ? `${address.host}:${address.port}` : null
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

/** The terminal tab in `worktreeId` that holds `ptyId`. Looks in that one workspace only. */
export function findTerminalTab(
  ptyId: string,
  worktreeId: string,
  ptyIdsByTabId: Readonly<Record<string, readonly string[]>>,
  tabsByWorktree: Readonly<Record<string, readonly { id: string }[]>>
): { worktreeId: string; tabId: string } | null {
  const tab = tabsByWorktree[worktreeId]?.find((entry) => ptyIdsByTabId[entry.id]?.includes(ptyId))
  return tab ? { worktreeId, tabId: tab.id } : null
}

const PACKAGE_RUNNER = /\/(pnpm|pnpx|npm|npx|yarn)(?:-cli)?(?:\.c?js)?$/
const NODE = /^node\d*$/
const PYTHON = /^python(\d+(\.\d+)?)?$/i
// Programs here are on PATH, so their bare name runs the same thing in a new shell.
const PATH_DIR = /^(\/opt\/homebrew|\/usr\/local|\/usr|)\/s?bin$|\/\.(bun|cargo|deno|local)\/bin$/

function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/**
 * The command as a person would type it again: `node /opt/homebrew/bin/pnpm dev` is `pnpm dev`.
 * The process table joins arguments with spaces, so an argument that held a space cannot be told
 * apart; the page shows this text before running it.
 */
export function prettyLaunchCommand(commandLine: string): string {
  const parts = commandLine.trim().split(/\s+/)
  const [program = '', script = '', ...rest] = parts
  const name = basename(program)
  const runner = PACKAGE_RUNNER.exec(script)
  if (NODE.test(name) && runner) {
    return [runner[1], ...rest].join(' ')
  }
  if (PYTHON.test(name)) {
    return ['python3', ...parts.slice(1)].join(' ')
  }
  const dir = program.slice(0, program.lastIndexOf('/'))
  if (program.startsWith('/') && PATH_DIR.test(dir)) {
    return [name, ...parts.slice(1)].join(' ')
  }
  return parts.join(' ')
}

/**
 * The other workspace whose process serves this page, or null when the tab's own workspace
 * serves it (or no workspace does). LOCAL-257.
 */
export function otherServingWorkspace(
  port: WorkspacePort | null,
  tabWorktreeId: string
): { worktreeId: string; name: string } | null {
  if (!port || port.kind !== 'workspace' || port.owner.worktreeId === tabWorktreeId) {
    return null
  }
  return { worktreeId: port.owner.worktreeId, name: port.owner.displayName }
}
