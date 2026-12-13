import { toast } from 'sonner'
import { AppWindow } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { ProfileDot } from './ProfileDot'
import { usePickerProfiles } from './ProfilePicker'
import { switchTabProfile } from './profile-actions'

/** The secondary choice in the chip's picker: another profile for this one tab, or back again. */
export function TabOnlyItems({
  browserTabId,
  tabProfile,
  inherited,
  ownTab
}: {
  browserTabId: string
  tabProfile: string
  inherited: string | null
  ownTab: boolean
}): React.JSX.Element | null {
  const profiles = usePickerProfiles()
  const moveTab = (profileId: string): void => {
    switchTabProfile(browserTabId, profileId)
    toast('This tab reloaded in another profile.')
  }
  if (ownTab && inherited) {
    return (
      <DropdownMenuItem onSelect={() => moveTab(inherited)}>
        <AppWindow className="size-3.5" />
        Put this tab back on the workspace profile
      </DropdownMenuItem>
    )
  }
  const others = profiles.filter((profile) => profile.id !== tabProfile)
  if (others.length === 0) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <AppWindow className="size-3.5" />
        Other profile for this tab only
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-60">
        <div className="scrollbar-sleek max-h-72 overflow-y-auto">
          {others.map((profile) => (
            <DropdownMenuItem key={profile.id} onSelect={() => moveTab(profile.id)}>
              <ProfileDot profileId={profile.id} size="sm" />
              <span className="truncate">{profile.name}</span>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
