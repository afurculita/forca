import { useAppStore } from '@/store'
import { DEFAULT_PROFILE_ID, localBrowserProfiles } from './profile-inheritance'

/** Moves one browser tab to another of this computer's profiles. The tab reloads. */
export function switchTabProfile(browserTabId: string, profileId: string): void {
  const state = useAppStore.getState()
  const profile = localBrowserProfiles(state).find((entry) => entry.id === profileId)
  // The partition goes with the id so a stale mirror cannot load the tab in the wrong jar.
  state.switchBrowserTabProfile(
    browserTabId,
    profileId === DEFAULT_PROFILE_ID ? null : profileId,
    profile?.partition ?? null
  )
}
