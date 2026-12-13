import { useAppStore } from '@/store'
import { ProfileDot, useProfileName } from './ProfileDot'
import { useForcaProfiles } from './profile-store'
import {
  inheritedProfileId,
  tabProfileId,
  worktreeUsesDesktopProfiles
} from './profile-inheritance'

/** A small profile dot on a browser tab, shown only when the tab does not use its workspace's profile. */
export function ProfileTabDot({
  tab
}: {
  tab: { worktreeId: string; sessionProfileId?: string | null; clientHost?: unknown }
}): React.JSX.Element | null {
  const picks = useForcaProfiles((state) => state.workspacePicks)
  const ownProfile = useAppStore((state) => {
    // A paired host's tabs use that host's profiles, which this computer cannot compare.
    if (tab.clientHost || !worktreeUsesDesktopProfiles(state, tab.worktreeId)) {
      return null
    }
    const inherited = inheritedProfileId(state, tab.worktreeId, picks)
    const own = tabProfileId(tab)
    return inherited !== null && own !== inherited ? own : null
  })
  const name = useProfileName(ownProfile ?? 'default')
  if (!ownProfile) {
    return null
  }
  return (
    <span className="mr-1 flex shrink-0 items-center" title={`This tab uses ${name}`}>
      <ProfileDot profileId={ownProfile} size="sm" />
      <span className="sr-only">{`Uses profile ${name}`}</span>
    </span>
  )
}
