import type { AppState } from '@/store/types'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { getRepoBrowserProfileId } from '@/store/slices/browser/profiles/browser-new-tab-profile'
import { getDefaultBrowserProfileForHost } from '@/store/slices/browser/hosts/browser-host-state'
import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import {
  getManagedBrowserProfileOwner,
  isManagedBrowserProfileOf
} from '../../../../../shared/browser/profiles/browser-profile-scope'

import { resolveWorkspacePick } from './workspace-pick'

export const DEFAULT_PROFILE_ID = 'default'
export const LOCAL_PROFILES_HOST = LOCAL_EXECUTION_HOST_ID

const NO_PROFILES: BrowserSessionProfile[] = []

type OwnerState = Pick<AppState, (typeof workspaceOwnerKeys)[number]>

/** Every store field the helpers below read, including upstream getRepoBrowserProfileId. */
export const PROFILE_INHERITANCE_FIELDS = [
  ...workspaceOwnerKeys,
  'browserSessionProfilesByHostId'
] as const
type ProfileInheritanceState = Pick<AppState, (typeof PROFILE_INHERITANCE_FIELDS)[number]>

/** This computer's profiles; local and SSH pages render in them. */
export function localBrowserProfiles(
  state: Pick<AppState, 'browserSessionProfilesByHostId'>
): BrowserSessionProfile[] {
  return state.browserSessionProfilesByHostId[LOCAL_EXECUTION_HOST_ID] ?? NO_PROFILES
}

/** True for local and SSH workspaces. A paired host's pages use that host's own profiles. */
export function worktreeUsesDesktopProfiles(state: OwnerState, worktreeId: string): boolean {
  const kind = parseExecutionHostId(getExecutionHostIdForWorktree(state, worktreeId))?.kind
  return kind === 'local' || kind === 'ssh'
}

/**
 * The profile a new tab in this workspace gets from its project: the project's pick, else its
 * own profile under the per-project or per-workspace setting, else the default. Null while a
 * managed profile is still being made.
 */
export function projectDefaultProfileId(
  state: ProfileInheritanceState,
  worktreeId: string
): string | null {
  const hostId = getExecutionHostIdForWorktree(state, worktreeId)
  const repoPick = getRepoBrowserProfileId(state, worktreeId, hostId)
  if (repoPick !== undefined) {
    return repoPick ?? DEFAULT_PROFILE_ID
  }
  const owner = worktreeUsesDesktopProfiles(state, worktreeId)
    ? getManagedBrowserProfileOwner(state.settings?.browserProfileScope, worktreeId)
    : null
  if (owner) {
    return (
      localBrowserProfiles(state).find((profile) => isManagedBrowserProfileOf(profile, owner))
        ?.id ?? null
    )
  }
  return getDefaultBrowserProfileForHost(state, hostId) ?? DEFAULT_PROFILE_ID
}

/** The profile this workspace's tabs follow unless a tab has its own. */
/** The workspace's own pick, if it still names a profile; undefined when it follows its project. */
export function workspacePickFor(
  state: ProfileInheritanceState,
  worktreeId: string,
  picks: Readonly<Record<string, string>>
): string | undefined {
  if (!worktreeUsesDesktopProfiles(state, worktreeId)) {
    return undefined
  }
  const pick = resolveWorkspacePick(picks[worktreeId], localBrowserProfiles(state))
  return pick === undefined ? undefined : (pick ?? DEFAULT_PROFILE_ID)
}

/**
 * The profile this workspace's tabs follow unless a tab has its own: the workspace pick, else
 * the project default. Pass the fork store's picks so callers re-render when they change.
 */
export function inheritedProfileId(
  state: ProfileInheritanceState,
  worktreeId: string,
  picks: Readonly<Record<string, string>>
): string | null {
  return workspacePickFor(state, worktreeId, picks) ?? projectDefaultProfileId(state, worktreeId)
}

export function tabProfileId(tab: { sessionProfileId?: string | null }): string {
  return tab.sessionProfileId ?? DEFAULT_PROFILE_ID
}
