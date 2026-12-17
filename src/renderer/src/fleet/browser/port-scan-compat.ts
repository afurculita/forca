import { useCallback } from 'react'
import { useAppStore } from '@/store/index'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  WorkspacePort,
  WorkspacePortScanResult
} from '../../../../shared/workspace/ports/workspace-ports'
import { runWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-client'
import { refreshWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-refresh'

// Fork helpers that upstream's port-scan rework (#71052) removed from workspace-port-actions.

/** The workspace a port belongs to, or null for a port outside every workspace. */
export function workspacePortOwnerWorktreeId(port: WorkspacePort): string | null {
  return port.kind === 'workspace' ? port.owner.worktreeId : null
}

/** One new scan of a host (never one already running), returned and not published to the store. */
export function scanWorkspacePortsForTarget(
  target: RuntimeClientTarget,
  repoId?: string,
  options?: { background?: boolean }
): Promise<WorkspacePortScanResult> {
  return runWorkspacePortScanForTarget(
    target,
    repoId,
    options?.background ? 'poll' : 'manual',
    true
  )
}

/** Scan one host now and publish the result, without the shared spinner. */
export function useFleetPortScan(): { scan: (runtimeTarget: RuntimeClientTarget) => void } {
  const scan = useCallback((runtimeTarget: RuntimeClientTarget) => {
    void refreshWorkspacePortScanForTarget({
      runtimeTarget,
      // A scan already running may have started before the server listened.
      fresh: true,
      replaceWorkspacePortScans: useAppStore.getState().replaceWorkspacePortScans,
      getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey
    })
  }, [])
  return { scan }
}
