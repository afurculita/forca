// Forca fork (LOCAL-258): which workspace a `*.forca.localhost` name belongs to, and which port its
// dev server listens on right now.
import type { Repo } from '../../../../shared/repository/repo-types'
import type { FleetStableHostTarget } from '../../../../shared/fleet/stable-hosts'
import { stableHostName } from '../../../../shared/fleet/stable-hosts'
import type {
  WorkspacePort,
  WorkspacePortProbe
} from '../../../../shared/workspace/ports/workspace-ports'

/** Where the proxy sends a request: a loopback address and port, http or https. */
export type StableHostRoute = FleetStableHostTarget & {
  connectHost: string
  protocol: 'http' | 'https'
}

export type StableHostEntry = { worktreeId: string; worktreeName: string; host: string }

/** One entry per local workspace. When two share a name, the first keeps it (a follow-up). */
export function buildStableHostTable(
  probes: readonly WorkspacePortProbe[],
  repos: readonly Pick<Repo, 'id' | 'displayName' | 'path'>[]
): Map<string, StableHostEntry> {
  const reposById = new Map(repos.map((repo) => [repo.id, repo]))
  const table = new Map<string, StableHostEntry>()
  for (const probe of probes) {
    const repo = reposById.get(probe.repoId)
    if (!repo) {
      continue
    }
    const host = stableHostName({
      repoName: repo.displayName,
      repoPath: repo.path,
      worktreePath: probe.path
    })
    if (!table.has(host)) {
      table.set(host, { worktreeId: probe.id, worktreeName: probe.displayName, host })
    }
  }
  return table
}

/**
 * The workspace's own web server. Forca's processes (the proxy itself) never count. When it runs
 * more than one, a port whose address a terminal printed wins, then the lowest port.
 */
export function pickServerPort(
  ports: readonly WorkspacePort[],
  worktreeId: string,
  ownPid: number
): Extract<WorkspacePort, { kind: 'workspace' }> | null {
  const candidates = ports.flatMap((port) =>
    port.kind === 'workspace' &&
    port.owner.worktreeId === worktreeId &&
    port.pid !== ownPid &&
    port.processName !== 'Electron'
      ? [port]
      : []
  )
  candidates.sort(
    (a, b) => Number(Boolean(b.advertisedUrl)) - Number(Boolean(a.advertisedUrl)) || a.port - b.port
  )
  return candidates[0] ?? null
}

/** A connectable loopback address for a listener: a wildcard bind is reached on loopback. */
export function connectHostFor(bindHost: string): string {
  const host = bindHost.replace(/^\[|\]$/g, '').toLowerCase()
  if (host === '::') {
    return '::1'
  }
  if (host === '*' || host === '0.0.0.0' || host === '' || host === 'localhost') {
    return '127.0.0.1'
  }
  return host
}

export function routeFor(
  entry: StableHostEntry,
  port: Extract<WorkspacePort, { kind: 'workspace' }> | null
): StableHostRoute {
  return {
    worktreeId: entry.worktreeId,
    worktreeName: entry.worktreeName,
    port: port?.port ?? null,
    connectHost: port ? connectHostFor(port.bindHost) : '127.0.0.1',
    protocol: port?.protocol === 'https' ? 'https' : 'http'
  }
}
