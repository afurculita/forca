// Forca fork (LOCAL-258): resolves stable names against the store's workspaces and a short-lived
// port scan, so many requests from one page load share one scan.
import type { WorkspacePort } from '../../../../shared/workspace/ports/workspace-ports'
import type { PortProbeStore } from '../../../ports/workspace-port-probe-cache'
import {
  getCachedStoreWorkspacePortProbes,
  scanWorkspacePortProbes
} from '../../../ports/workspace-port-ownership'
import {
  buildStableHostTable,
  pickServerPort,
  routeFor,
  type StableHostEntry,
  type StableHostRoute
} from './stable-host-routes'

/** A page load sends many requests; one scan serves them all for this long. */
const SCAN_FRESH_MS = 3_000
/** When the name has no server yet, a scan older than this is redone before saying so. */
const RESCAN_WHEN_MISSING_MS = 750

export type StableHostResolver = {
  resolve: (host: string) => Promise<StableHostRoute | null>
  hostFor: (worktreeId: string) => string | null
  /** A request failed to connect: the next one scans again. */
  forgetScan: () => void
}

export function createStableHostResolver(store: PortProbeStore): StableHostResolver {
  let table: { key: unknown; repos: unknown; byHost: Map<string, StableHostEntry> } | null = null
  let scan: { at: number; ports: Promise<readonly WorkspacePort[]> } | null = null

  function currentTable(): Map<string, StableHostEntry> {
    const snapshot = getCachedStoreWorkspacePortProbes(store)
    const repos = store.getRepos()
    if (!table || table.key !== snapshot || table.repos !== repos) {
      table = { key: snapshot, repos, byHost: buildStableHostTable(snapshot.probes, repos) }
    }
    return table.byHost
  }

  function scanPorts(maxAgeMs: number): Promise<readonly WorkspacePort[]> {
    const now = Date.now()
    if (scan && now - scan.at <= maxAgeMs) {
      return scan.ports
    }
    const probeCache = getCachedStoreWorkspacePortProbes(store)
    const ports = scanWorkspacePortProbes(probeCache.probes, { probeCache }).then(
      (result) => result.ports,
      () => []
    )
    scan = { at: now, ports }
    return ports
  }

  return {
    async resolve(host) {
      const entry = currentTable().get(host.toLowerCase())
      if (!entry) {
        return null
      }
      let port = pickServerPort(await scanPorts(SCAN_FRESH_MS), entry.worktreeId, process.pid)
      if (!port) {
        port = pickServerPort(
          await scanPorts(RESCAN_WHEN_MISSING_MS),
          entry.worktreeId,
          process.pid
        )
      }
      return routeFor(entry, port)
    },
    hostFor(worktreeId) {
      for (const entry of currentTable().values()) {
        if (entry.worktreeId === worktreeId) {
          return entry.host
        }
      }
      return null
    },
    forgetScan() {
      scan = null
    }
  }
}
