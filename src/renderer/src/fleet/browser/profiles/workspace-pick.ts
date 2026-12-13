import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { useForcaProfiles } from './profile-store'

// Imported by upstream's browser-new-tab-profile.ts, so this file must not import it back.

/** A pick names a profile only while the list proves it still exists; a deleted one falls through. */
export function resolveWorkspacePick(
  pick: string | undefined,
  localProfiles: readonly BrowserSessionProfile[] | undefined
): string | null | undefined {
  if (!pick) {
    return undefined
  }
  if (pick === 'default') {
    return null
  }
  // Only a real listing (it always has Default) proves a deletion; before it loads, trust the pick.
  if (
    localProfiles?.some((profile) => profile.id === 'default') &&
    !localProfiles.some((profile) => profile.id === pick)
  ) {
    return undefined
  }
  return pick
}

/**
 * Forca fork seam for planNewBrowserTabProfile: the workspace's own profile pick (null = Default),
 * or undefined to fall through to the project pick, the scope setting and the host default.
 * Only local and SSH pages, which render in this computer's profiles, take it.
 */
export function forcaWorkspaceProfilePick(
  state: {
    browserSessionProfilesByHostId: Partial<Record<ExecutionHostId, BrowserSessionProfile[]>>
  },
  worktreeId: string,
  hostId: ExecutionHostId
): string | null | undefined {
  const kind = parseExecutionHostId(hostId)?.kind
  if (kind !== 'local' && kind !== 'ssh') {
    return undefined
  }
  return resolveWorkspacePick(
    useForcaProfiles.getState().workspacePicks[worktreeId],
    state.browserSessionProfilesByHostId[LOCAL_EXECUTION_HOST_ID]
  )
}

/** Forca fork seam for workspace removal: a removed workspace leaves no pick behind. */
export function forgetForcaWorkspaceProfile(worktreeId: string): void {
  useForcaProfiles.getState().forgetWorkspace(worktreeId)
}
