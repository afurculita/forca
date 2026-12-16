import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'

// Forca fork (LOCAL-260): who holds a taken port, and which port is free instead.

const SEARCH_AHEAD = 100

/** The first port after `port` that nothing in the scan listens on, or null. */
export function nextFreePort(port: number, ports: readonly WorkspacePort[]): number | null {
  const taken = new Set(ports.map((entry) => entry.port))
  for (let next = port + 1; next <= Math.min(65_535, port + SEARCH_AHEAD); next++) {
    if (!taken.has(next)) {
      return next
    }
  }
  return null
}

export type PortHolder =
  /** A server started from a workspace: maybe the same one that failed. */
  | {
      kind: 'workspace'
      port: WorkspacePort & { kind: 'workspace' }
      worktreeId: string
      name: string
      sameWorkspace: boolean
    }
  /** A program outside the workspaces, or in a container. */
  | { kind: 'other'; port: WorkspacePort; processName: string | null }
  /** The scan does not see a listener (it stopped, or belongs to another user). */
  | { kind: 'unknown' }

/** The listener on the taken port. A workspace server wins over others on the same port. */
export function findPortHolder(
  port: number,
  ports: readonly WorkspacePort[],
  failedWorktreeId: string
): PortHolder {
  const matches = ports.filter((entry) => entry.port === port)
  const workspace = matches.find(
    (entry): entry is WorkspacePort & { kind: 'workspace' } => entry.kind === 'workspace'
  )
  if (workspace) {
    return {
      kind: 'workspace',
      port: workspace,
      worktreeId: workspace.owner.worktreeId,
      name: workspace.owner.displayName,
      sameWorkspace: workspace.owner.worktreeId === failedWorktreeId
    }
  }
  const other = matches[0]
  if (other) {
    return { kind: 'other', port: other, processName: other.processName?.trim() || null }
  }
  return { kind: 'unknown' }
}
