// Forca fork: terminals shared with every room are read-only to agents (fleet/plans/shared-tabs.md,
// step 4). The renderer owns which tabs are shared and sends each workspace's list of read-only
// PTYs here when it changes; this runtime keeps it in memory. The server bundle must stay ASCII.

const readOnlyByWorkspace = new Map<string, ReadonlySet<string>>()

export const SHARED_TERMINAL_READ_ONLY_MESSAGE =
  "This terminal is shared with every room. Ask the person to turn on 'Agents can type'."

/** Replaces a workspace's read-only shared terminals. An empty list clears it. */
export function setReadOnlySharedTerminals(worktreeId: string, ptyIds: readonly string[]): void {
  if (ptyIds.length === 0) {
    readOnlyByWorkspace.delete(worktreeId)
    return
  }
  readOnlyByWorkspace.set(worktreeId, new Set(ptyIds))
}

export function isReadOnlySharedTerminal(ptyId: string): boolean {
  for (const ptyIds of readOnlyByWorkspace.values()) {
    if (ptyIds.has(ptyId)) {
      return true
    }
  }
  return false
}

/**
 * Refuses agent input (`orca terminal send` and other programmatic sends) to a read-only shared
 * terminal. The person's own typing never comes through here as programmatic, so it is never
 * blocked.
 */
export function assertSharedTerminalWritable(
  ptyId: string | null | undefined,
  inputSource: string | undefined
): void {
  if (inputSource === 'programmatic' && ptyId && isReadOnlySharedTerminal(ptyId)) {
    throw new Error(SHARED_TERMINAL_READ_ONLY_MESSAGE)
  }
}

/** Tests only. */
export function resetReadOnlySharedTerminals(): void {
  readOnlyByWorkspace.clear()
}
