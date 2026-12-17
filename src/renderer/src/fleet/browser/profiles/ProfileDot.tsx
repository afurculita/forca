import { cn } from '@/lib/class-names'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { translateBrowserSessionProfileLabel } from '@/lib/browser/profiles/browser-session-profile-label'
import { profileDisplayName, resolveProfileLook, type ProfileLook } from './profile-look'
import { useForcaProfiles } from './profile-store'
import { localBrowserProfiles } from './profile-inheritance'
import { useContainer } from '../containers/container-store'

export function useProfileLook(profileId: string): ProfileLook {
  const stored = useForcaProfiles((state) => state.looks[profileId])
  const container = useContainer(profileId)
  if (container) {
    return { color: container.color, emoji: container.icon, name: container.name }
  }
  return stored ?? resolveProfileLook({}, profileId)
}

/** The name to show for one of this computer's profiles, with the Forca rename applied. */
export function useProfileName(profileId: string): string {
  const label = useAppStoreFields(
    ['browserSessionProfilesByHostId'],
    (state) => localBrowserProfiles(state).find((profile) => profile.id === profileId)?.label
  )
  const look = useForcaProfiles((state) => state.looks[profileId])
  const container = useContainer(profileId)
  if (container) {
    return container.name
  }
  return profileDisplayName(
    look,
    translateBrowserSessionProfileLabel(
      label ?? (profileId === 'default' ? null : 'Profile'),
      profileId
    )
  )
}

const SIZES = {
  xs: 'size-2.5 text-[0px]',
  sm: 'size-3.5 text-[8px]',
  md: 'size-[18px] text-[10.5px]',
  lg: 'size-7 text-[15px]'
} as const

/** A round colored mark with the profile's emoji. Decorative: callers say the name in text. */
export function LookDot({
  look,
  size = 'md',
  className
}: {
  look: ProfileLook
  size?: keyof typeof SIZES
  className?: string
}): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      data-forca-profile-dot=""
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full leading-none',
        SIZES[size],
        className
      )}
      style={{ backgroundColor: look.color }}
    >
      {size === 'xs' ? null : look.emoji}
    </span>
  )
}

export function ProfileDot({
  profileId,
  size,
  className
}: {
  profileId: string
  size?: keyof typeof SIZES
  className?: string
}): React.JSX.Element {
  return <LookDot look={useProfileLook(profileId)} size={size} className={className} />
}
