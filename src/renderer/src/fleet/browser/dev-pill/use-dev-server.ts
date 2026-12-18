import { useEffect, useRef, useState } from 'react'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { FleetDevServerInfo } from '../../../../../shared/fleet/dev-server'
import type { FleetStableHostTarget } from '../../../../../shared/fleet/stable-hosts'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { localAddressKey, prettyLaunchCommand, serverKindLabel } from '../dev-badge/dev-badge-model'
import { rememberDevServer } from '../dev-badge/dev-server-memory'
import { useServingPort } from '../dev-badge/use-serving-port'
import { scanLocalPortsNow } from '../port-clash/port-clash-actions'
import { useStableHostServer } from '../stable-hosts/use-stable-host-server'

// Forca fork (LOCAL-255, fleet/plans/dev-pill.md): which local server serves a page, and what
// main knows about it. Moved out of the old DevServerBadge so the dev pill and its panel share it.

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget(LOCAL_TARGET)

export type DevServerReadInfo = FleetDevServerInfo & { uptimeMs: number | null }

/** Uptime is worked out here, when the info arrives, so the pill never reads the clock while drawing. */
async function readInfo(pid: number | undefined): Promise<DevServerReadInfo | null> {
  const api = window.api.fleet?.devServer
  const info = pid && api ? await api.info(pid) : null
  if (!info) {
    return null
  }
  return { ...info, uptimeMs: info.startedAt === null ? null : Date.now() - info.startedAt }
}

export type DevServer = {
  ports: readonly WorkspacePort[] | undefined
  /** The server that answers this page, or null. */
  port: WorkspacePort | null
  /** The local nginx or Caddy in front of it, when the page goes through one. */
  via: ReturnType<typeof useServingPort>['via']
  /** A stable `*.forca.localhost` address whose workspace runs no server (LOCAL-258). */
  stopped: FleetStableHostTarget | null
  info: DevServerReadInfo | null
  kind: string
}

/** `open`: the panel is open, so uptime and terminal are read again and never stale there. */
export function useDevServer(url: string, open: boolean): DevServer {
  const ports = useAppStoreKey('workspacePortScansByKey', (scans) => scans[LOCAL_SCAN_KEY]?.ports)
  // A page behind a local nginx or Caddy shows the app server the proxy forwards to.
  const served = useServingPort(url, ports)
  // A `*.forca.localhost` page is served through Forca's proxy: show the server behind it (LOCAL-258).
  const stableHost = useStableHostServer(url, ports)
  const port = served.port ?? stableHost.port
  const via = served.port ? served.via : null
  const pid = port?.pid
  // Tagged with its pid, so a new server never shows the old one's facts.
  const [read, setRead] = useState<{ pid: number; info: DevServerReadInfo } | null>(null)
  const info = read && read.pid === pid ? read.info : null

  // A server started a moment ago is not in the 30-second scan yet: look once for this address.
  const scannedFor = useRef<string | null>(null)
  const address = localAddressKey(url)
  useEffect(() => {
    if (port || !address || scannedFor.current === address) {
      return
    }
    scannedFor.current = address
    void scanLocalPortsNow()
  }, [port, address])

  // Read again after every port scan and when the panel opens: one read can come back empty (a
  // slow `ps` while the app starts), and a later one fills in the terminal and command. A failed
  // read keeps the last one.
  useEffect(() => {
    if (!pid) {
      return
    }
    let cancelled = false
    void readInfo(pid).then((next) => {
      if (!cancelled && next) {
        setRead({ pid, info: next })
      }
    })
    return () => {
      cancelled = true
    }
  }, [pid, ports, open])

  // Remember what runs here, so the page can offer to start it again once it stops (LOCAL-256).
  useEffect(() => {
    if (!port || port.kind !== 'workspace' || !info?.launchCommand) {
      return
    }
    rememberDevServer({
      port: port.port,
      worktreeId: info.ptyWorktreeId ?? port.owner.worktreeId,
      worktreeName: port.owner.displayName,
      kind: serverKindLabel(info.commandLine, port.processName),
      command: prettyLaunchCommand(info.launchCommand),
      cwd: info.launchCwd,
      ptyId: info.ptyId
    })
  }, [port, info])

  return {
    ports,
    port,
    via,
    stopped: port ? null : stableHost.stopped,
    info,
    kind: serverKindLabel(info?.commandLine, port?.processName)
  }
}
