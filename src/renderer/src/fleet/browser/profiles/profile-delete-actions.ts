import type { AppState } from '@/store/types'
import { useAppStore } from '@/store'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { getDefaultBrowserProfileForHost } from '@/store/slices/browser/hosts/browser-host-state'
import {
  inheritedProfileId,
  LOCAL_PROFILES_HOST,
  tabProfileId,
  worktreeUsesDesktopProfiles
} from './profile-inheritance'
import { profileDeleteImpact } from './profile-delete-impact'
import { switchTabProfile } from './profile-actions'
import { useForcaProfiles } from './profile-store'
import { worktreeDisplayName } from './workspace-name'
import { containerIdsOf } from '../containers/container-actions'

function desktopTabs(state: AppState): { id: string; worktreeId: string; profileId: string }[] {
  return ownWorkspaceEntries(state.browserTabsByWorktree).flatMap(([worktreeId, tabs]) =>
    worktreeUsesDesktopProfiles(state, worktreeId)
      ? tabs
          .filter((tab) => !tab.clientHost)
          .map((tab) => ({ id: tab.id, worktreeId, profileId: tabProfileId(tab) }))
      : []
  )
}

/** What deleting this profile changes, as plain lines for the confirm. */
export function collectDeleteImpact(state: AppState, profileId: string): string[] {
  return profileDeleteImpact({
    profileId,
    projects: state.repos.map((repo) => ({
      name: repo.displayName,
      profileId: repo.browserProfileId
    })),
    workspaces: Object.entries(useForcaProfiles.getState().workspacePicks).map(
      ([worktreeId, picked]) => ({
        name: worktreeDisplayName(state, worktreeId),
        profileId: picked
      })
    ),
    openTabProfileIds: desktopTabs(state).map((tab) => tab.profileId),
    defaultForNewTabs: getDefaultBrowserProfileForHost(state, LOCAL_PROFILES_HOST)
  })
}

/** After a delete: tabs that used the profile reload in what their workspace now inherits. */
export function moveTabsOffDeletedProfile(profileId: string): void {
  const state = useAppStore.getState()
  const picks = useForcaProfiles.getState().workspacePicks
  // Its containers go with it, so their tabs move too.
  const gone = new Set([profileId, ...containerIdsOf(profileId)])
  for (const tab of desktopTabs(state)) {
    if (gone.has(tab.profileId)) {
      switchTabProfile(tab.id, inheritedProfileId(state, tab.worktreeId, picks) ?? 'default')
    }
  }
}

/** collectDeleteImpact on the current state, for components (they may not read the store directly). */
export function collectDeleteImpactNow(profileId: string): string[] {
  return collectDeleteImpact(useAppStore.getState(), profileId)
}
