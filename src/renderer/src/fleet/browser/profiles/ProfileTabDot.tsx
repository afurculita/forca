import { useAppStoreFields } from '@/store/use-app-store-keys'
import { ProfileDot, useProfileName } from './ProfileDot'
import { useForcaProfiles } from './profile-store'
import { useContainer } from '../containers/container-store'
import { ContainerTabIndicator } from '../containers/ContainerTabIndicator'
import {
  inheritedProfileId,
  PROFILE_INHERITANCE_FIELDS,
  tabProfileId,
  worktreeUsesDesktopProfiles
} from './profile-inheritance'

/**
 * A small profile dot on a browser tab, shown only when the tab does not use its workspace's
 * profile; a container tab shows its container's color instead.
 */
export function ProfileTabDot({
  tab
}: {
  tab: { worktreeId: string; sessionProfileId?: string | null; clientHost?: unknown }
}): React.JSX.Element | null {
  const picks = useForcaProfiles((state) => state.workspacePicks)
  const ownProfile = useAppStoreFields(PROFILE_INHERITANCE_FIELDS, (state) => {
    // A paired host's tabs use that host's profiles, which this computer cannot compare.
    if (tab.clientHost || !worktreeUsesDesktopProfiles(state, tab.worktreeId)) {
      return null
    }
    const inherited = inheritedProfileId(state, tab.worktreeId, picks)
    const own = tabProfileId(tab)
    return inherited !== null && own !== inherited ? own : null
  })
  const name = useProfileName(ownProfile ?? 'default')
  const container = useContainer(tab.clientHost ? null : tab.sessionProfileId)
  if (container) {
    return <ContainerTabIndicator container={container} />
  }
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
