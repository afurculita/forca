import { useEffect, useRef, useState } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { ProfileDot, useProfileName } from './ProfileDot'
import { ProfilePickerItems } from './ProfilePicker'
import { LOCAL_PROFILES_HOST, tabProfileId } from './profile-inheritance'
import { TabOnlyItems } from './TabOnlyItems'
import { WorkspacePickerItems, useWorkspaceProfiles } from './WorkspaceProfileMenu'
import { switchTabProfile } from './profile-actions'

/** Below this address-bar width the chip shows only its dot; the name moves to the tooltip. */
const NARROW_WIDTH = 360

function useIsNarrow(ref: React.RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const field = ref.current?.parentElement
    if (!field) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      setNarrow((entry?.contentRect.width ?? NARROW_WIDTH) < NARROW_WIDTH)
    })
    observer.observe(field)
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

/**
 * The profile chip at the left of the address bar: dot, emoji and name of this tab's profile.
 * Opens the one profile picker. Only local and SSH pages show it.
 */
export function ProfileChip({
  worktreeId,
  browserTabId
}: {
  worktreeId: string
  browserTabId: string
}): React.JSX.Element | null {
  const wrapRef = useRef<HTMLSpanElement>(null)
  const narrow = useIsNarrow(wrapRef)
  const tabProfile = useAppStoreEntry('browserTabsByWorktree', worktreeId, (tabs) => {
    const tab = tabs?.find((entry) => entry.id === browserTabId)
    return tab ? tabProfileId(tab) : null
  })
  const { usesDesktopProfiles, pick, inherited } = useWorkspaceProfiles(worktreeId)
  const name = useProfileName(tabProfile ?? 'default')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (open) {
      void appStoreActions.fetchBrowserSessionProfiles(LOCAL_PROFILES_HOST)
    }
  }, [open])
  if (!tabProfile) {
    return null
  }
  const ownTab = inherited !== null && tabProfile !== inherited
  const why = ownTab
    ? 'this tab only'
    : pick !== undefined
      ? 'picked for this workspace'
      : 'project default'
  const tabOnly = (
    <TabOnlyItems
      browserTabId={browserTabId}
      tabProfile={tabProfile}
      inherited={inherited}
      ownTab={ownTab}
    />
  )
  return (
    <span
      ref={wrapRef}
      className="flex shrink-0 items-center"
      // The address field focuses its input on any press; the chip and its menu keep their own clicks.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-forca-profile-chip=""
                aria-label={`Browser profile: ${name}, ${why}. Change`}
                className={cn(
                  'flex max-w-52 shrink-0 items-center gap-1.5 rounded-full border border-border/70 py-px pl-px text-xs text-foreground hover:bg-accent',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  narrow ? 'pr-px' : 'pr-2',
                  open && 'bg-accent'
                )}
              >
                <ProfileDot profileId={tabProfile} />
                {narrow ? null : (
                  <span className="truncate">
                    {name}
                    {ownTab ? (
                      <span className="text-status-warning-text"> · this tab only</span>
                    ) : null}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            Profile: {name} ({why})
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="start" side="bottom" sideOffset={6} className="w-72">
          {usesDesktopProfiles ? (
            <WorkspacePickerItems worktreeId={worktreeId}>{tabOnly}</WorkspacePickerItems>
          ) : (
            // A page this computer renders for a paired workspace: only this tab can change.
            <ProfilePickerItems
              heading="Browser profile for this tab"
              projectDefaultId={null}
              hideProjectDefault
              value={tabProfile}
              onPick={(profileId) => (profileId ? switchTabProfile(browserTabId, profileId) : null)}
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
