import type { AppState } from '@/store/types'
import { useAppStore } from '@/store'
import { getDefaultBrowserProfileForHost } from '@/store/slices/browser/hosts/browser-host-state'
import {
  inheritedProfileId,
  LOCAL_PROFILES_HOST,
  tabProfileId,
  worktreeUsesDesktopProfiles
} from './profile-inheritance'
import { profileDeleteImpact } from './profile-delete-impact'
import { switchTabProfile } from './profile-actions'

function desktopTabs(state: AppState): { id: string; worktreeId: string; profileId: string }[] {
  return Object.entries(state.browserTabsByWorktree).flatMap(([worktreeId, tabs]) =>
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
    workspaces: [],
    openTabProfileIds: desktopTabs(state).map((tab) => tab.profileId),
    defaultForNewTabs: getDefaultBrowserProfileForHost(state, LOCAL_PROFILES_HOST)
  })
}

/** After a delete: tabs that used the profile reload in what their workspace now inherits. */
export function moveTabsOffDeletedProfile(profileId: string): void {
  const state = useAppStore.getState()
  for (const tab of desktopTabs(state)) {
    if (tab.profileId === profileId) {
      switchTabProfile(tab.id, inheritedProfileId(state, tab.worktreeId) ?? 'default')
    }
  }
}
