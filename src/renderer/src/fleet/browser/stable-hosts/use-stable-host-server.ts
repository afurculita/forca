import { useEffect, useMemo, useState } from 'react'
import { useQuietPortScan } from '@/lib/workspace-ports/use-quiet-port-scan'
import {
  stableHostOfUrl,
  type FleetStableHostTarget
} from '../../../../../shared/fleet/stable-hosts'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
/** While nothing runs, ask again this often so the badge turns back once the server starts. */
const STOPPED_POLL_MS = 3_000

/** The scanned port the stable name forwards to now, when the scan has it. */
export function findStableServerPort(
  target: FleetStableHostTarget | null,
  ports: readonly WorkspacePort[] | null | undefined
): WorkspacePort | null {
  if (!target || target.port === null || !ports) {
    return null
  }
  return (
    ports.find(
      (port) =>
        port.kind === 'workspace' &&
        port.port === target.port &&
        port.owner.worktreeId === target.worktreeId
    ) ?? null
  )
}

/**
 * Forca fork (LOCAL-258): for a page on `<worktree>.<repo>.forca.localhost`, the server behind it
 * (so the dev badge shows `:5173 · vite`), or the workspace when nothing runs there.
 */
export function useStableHostServer(
  url: string,
  ports: readonly WorkspacePort[] | null | undefined
): { port: WorkspacePort | null; stopped: FleetStableHostTarget | null } {
  const host = stableHostOfUrl(url)
  const [read, setRead] = useState<{ host: string; target: FleetStableHostTarget | null } | null>(
    null
  )
  const [tick, setTick] = useState(0)
  const target = read && read.host === host ? read.target : null
  const { scan } = useQuietPortScan()

  useEffect(() => {
    const api = window.api.fleet?.devServer
    if (!host || !api) {
      return
    }
    let cancelled = false
    api.stableHost(host).then(
      (next) => {
        if (!cancelled) {
          setRead({ host, target: next })
        }
      },
      () => {}
    )
    return () => {
      cancelled = true
    }
  }, [host, ports, tick])

  const stopped = target && target.port === null ? target : null
  useEffect(() => {
    if (!stopped) {
      return
    }
    const timer = window.setTimeout(() => setTick((value) => value + 1), STOPPED_POLL_MS)
    return () => window.clearTimeout(timer)
  }, [stopped, tick])

  const port = useMemo(() => findStableServerPort(target, ports), [target, ports])
  // The proxy found a server the last scan here has not seen yet: scan once for it.
  const missingPort = target && target.port !== null && !port ? target.port : null
  useEffect(() => {
    if (missingPort !== null) {
      scan(LOCAL_TARGET)
    }
  }, [missingPort, scan])

  return { port, stopped }
}
