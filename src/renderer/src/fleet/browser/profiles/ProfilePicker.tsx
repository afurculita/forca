import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { ProfileDot, useProfileName } from './ProfileDot'
import { localBrowserProfiles } from './profile-inheritance'
import { profileDisplayName } from './profile-look'
import { useForcaProfiles } from './profile-store'
import { useContainerIds, withoutContainers } from '../containers/container-store'
import { translateBrowserSessionProfileLabel } from '@/lib/browser/profiles/browser-session-profile-label'

/** The radio value of the "Project default" row. */
export const PROJECT_DEFAULT_VALUE = '__project_default__'
const FILTER_ABOVE = 7

export function openBrowserProfileSettings(): void {
  appStoreActions.openSettingsTarget({
    pane: 'browser',
    repoId: null,
    sectionId: 'browser-session-cookies'
  })
  appStoreActions.openSettingsPage()
}

/** This computer's profiles in display order (Default first), with Forca names. */
export function usePickerProfiles(): { id: string; name: string }[] {
  const allProfiles = useAppStoreFields(['browserSessionProfilesByHostId'], localBrowserProfiles)
  const containerIds = useContainerIds()
  const profiles = withoutContainers(allProfiles, containerIds)
  const looks = useForcaProfiles((state) => state.looks)
  const sorted = [
    ...profiles.filter((profile) => profile.id === 'default'),
    ...profiles.filter((profile) => profile.id !== 'default')
  ]
  return sorted.map((profile) => ({
    id: profile.id,
    name: profileDisplayName(
      looks[profile.id],
      translateBrowserSessionProfileLabel(profile.label, profile.id)
    )
  }))
}

function ProjectDefaultRow({ profileId }: { profileId: string | null }): React.JSX.Element {
  const name = useProfileName(profileId ?? 'default')
  return (
    <DropdownMenuRadioItem value={PROJECT_DEFAULT_VALUE} indicator="check">
      <span>Project default</span>
      <span className="ml-auto flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
        {profileId ? (
          <>
            <ProfileDot profileId={profileId} size="sm" />
            {name}
          </>
        ) : (
          'being made'
        )}
      </span>
    </DropdownMenuRadioItem>
  )
}

/**
 * The one profile picker, inside a dropdown menu or submenu: "Project default" first, then
 * every profile, then whatever the caller adds (this tab only, new profile).
 */
export function ProfilePickerItems({
  heading,
  projectDefaultId,
  value,
  onPick,
  hideProjectDefault = false,
  children
}: {
  heading: string
  /** What "Project default" resolves to; null while a managed profile is being made. */
  projectDefaultId: string | null
  /** PROJECT_DEFAULT_VALUE or a profile id. */
  value: string
  /** Null picks the project default. */
  onPick: (profileId: string | null) => void
  /** For pages whose workspace has no project default on this computer. */
  hideProjectDefault?: boolean
  children?: React.ReactNode
}): React.JSX.Element {
  const profiles = usePickerProfiles()
  const [filter, setFilter] = useState('')
  const query = filter.trim().toLowerCase()
  const shown = query
    ? profiles.filter((profile) => profile.name.toLowerCase().includes(query))
    : profiles
  return (
    <>
      <p className="max-w-72 truncate px-2 py-1.5 text-xs text-muted-foreground">{heading}</p>
      {profiles.length > FILTER_ABOVE ? (
        <Input
          aria-label="Find a profile"
          placeholder="Find a profile"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          // Menu typeahead would eat the letters; arrows and Escape still reach the menu.
          onKeyDown={(event) => {
            if (!['Escape', 'ArrowDown', 'ArrowUp', 'Tab'].includes(event.key)) {
              event.stopPropagation()
            }
          }}
          className="mx-1 mb-1 h-7 w-[calc(100%-8px)]"
        />
      ) : null}
      <DropdownMenuRadioGroup
        value={value}
        onValueChange={(next) => onPick(next === PROJECT_DEFAULT_VALUE ? null : next)}
      >
        <div className="scrollbar-sleek max-h-60 overflow-y-auto">
          {query || hideProjectDefault ? null : (
            <>
              <ProjectDefaultRow profileId={projectDefaultId} />
              <DropdownMenuSeparator />
            </>
          )}
          {shown.map((profile) => (
            <DropdownMenuRadioItem key={profile.id} value={profile.id} indicator="check">
              <ProfileDot profileId={profile.id} />
              <span className="truncate">{profile.name}</span>
            </DropdownMenuRadioItem>
          ))}
          {shown.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">No profile matches.</p>
          ) : null}
        </div>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      {children}
      <DropdownMenuItem onSelect={openBrowserProfileSettings}>
        <SlidersHorizontal className="size-3.5" />
        Manage profiles…
      </DropdownMenuItem>
    </>
  )
}
