import { useEffect, useMemo, useState } from 'react'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { FleetDevServerInfo } from '../../../../../shared/fleet/dev-server'
import { findDevServerPort, findTerminalTab, serverKindLabel } from '../dev-badge/dev-badge-model'
import { useLocalNameIsThisMac } from '../dev-badge/use-local-name-is-this-mac'

// Forca fork (LOCAL-264): the terminal that runs a local page's server, found the way the dev
// badge finds it (LOCAL-255): the port scan gives the server's process, main gives its terminal.

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })

export type ServerLogSource = {
  port: number
  kind: string
  /** Null when the server was not started in a Forca terminal. */
  ptyId: string | null
  terminal: { worktreeId: string; tabId: string } | null
}

export function useServerLogSource(url: string): ServerLogSource | null {
  const ports = useAppStoreKey('workspacePortScansByKey', (scans) => scans[LOCAL_SCAN_KEY]?.ports)
  const localNameIsThisMac = useLocalNameIsThisMac(url)
  const port = useMemo(
    () => findDevServerPort(url, ports, localNameIsThisMac),
    [url, ports, localNameIsThisMac]
  )
  const pid = port?.pid
  // Tagged with its pid, so a new server never shows the old one's terminal.
  const [read, setRead] = useState<{ pid: number; info: FleetDevServerInfo } | null>(null)
  const info = read && read.pid === pid ? read.info : null

  // Read again after every port scan: an early read can come back without the terminal.
  useEffect(() => {
    const api = window.api.fleet?.devServer
    if (!pid || !api) {
      return
    }
    let cancelled = false
    void api.info(pid).then((next) => {
      if (!cancelled && next) {
        setRead({ pid, info: next })
      }
    })
    return () => {
      cancelled = true
    }
  }, [pid, ports])

  const ptyId = info?.ptyId ?? null
  const ptyWorktreeId = info?.ptyWorktreeId ?? null
  // A string, not an object: a new object on every store change would re-render forever.
  const tabId = useAppStoreFields(['ptyIdsByTabId', 'tabsByWorktree'], (state) => {
    const found =
      ptyId && ptyWorktreeId
        ? findTerminalTab(ptyId, ptyWorktreeId, state.ptyIdsByTabId, state.tabsByWorktree)
        : null
    return found ? found.tabId : null
  })
  const portNumber = port?.port ?? null
  const kind = port ? serverKindLabel(info?.commandLine, port.processName) : ''
  return useMemo(
    () =>
      portNumber === null
        ? null
        : {
            port: portNumber,
            kind,
            ptyId,
            terminal: tabId && ptyWorktreeId ? { worktreeId: ptyWorktreeId, tabId } : null
          },
    [portNumber, kind, ptyId, tabId, ptyWorktreeId]
  )
}
