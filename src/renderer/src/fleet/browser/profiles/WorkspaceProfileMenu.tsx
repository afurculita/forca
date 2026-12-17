import { Globe, Plus } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { ProfileDot, useProfileName } from './ProfileDot'
import { PROJECT_DEFAULT_VALUE, ProfilePickerItems } from './ProfilePicker'
import {
  inheritedProfileId,
  LOCAL_PROFILES_HOST,
  PROFILE_INHERITANCE_FIELDS,
  projectDefaultProfileId,
  workspacePickFor,
  worktreeUsesDesktopProfiles
} from './profile-inheritance'
import { useForcaProfiles } from './profile-store'
import { worktreeDisplayName } from './workspace-name'
import { requestWorkspaceProfile } from './workspace-switch'
import { useNewProfileRequests } from './new-profile-request'

/** The workspace's pick, its project default and what its tabs inherit, kept current. */
export function useWorkspaceProfiles(worktreeId: string): {
  usesDesktopProfiles: boolean
  pick: string | undefined
  projectDefault: string | null
  inherited: string | null
} {
  const picks = useForcaProfiles((state) => state.workspacePicks)
  return {
    usesDesktopProfiles: useAppStoreFields(workspaceOwnerKeys, (state) =>
      worktreeUsesDesktopProfiles(state, worktreeId)
    ),
    pick: useAppStoreFields(PROFILE_INHERITANCE_FIELDS, (state) =>
      workspacePickFor(state, worktreeId, picks)
    ),
    projectDefault: useAppStoreFields(PROFILE_INHERITANCE_FIELDS, (state) =>
      projectDefaultProfileId(state, worktreeId)
    ),
    inherited: useAppStoreFields(PROFILE_INHERITANCE_FIELDS, (state) =>
      inheritedProfileId(state, worktreeId, picks)
    )
  }
}

function DeletedPickNote({ worktreeId }: { worktreeId: string }): React.JSX.Element | null {
  const deletedName = useForcaProfiles((state) => state.deletedPickNotes[worktreeId])
  const dismiss = useForcaProfiles((state) => state.dismissNote)
  if (!deletedName) {
    return null
  }
  return (
    <div className="mx-1 mb-1 flex items-start gap-2 rounded-md bg-status-warning-background px-2 py-1.5 text-xs text-status-warning-foreground">
      <span className="flex-1">
        “{deletedName}” was deleted. This workspace now uses the project default.
      </span>
      <Button type="button" variant="ghost-muted" size="xs" onClick={() => dismiss(worktreeId)}>
        OK
      </Button>
    </div>
  )
}

/** The profile picker for one workspace: a pick here is saved for the workspace. */
export function WorkspacePickerItems({
  worktreeId,
  children
}: {
  worktreeId: string
  children?: React.ReactNode
}): React.JSX.Element {
  const { pick, projectDefault } = useWorkspaceProfiles(worktreeId)
  const name = useAppStoreFields(['folderWorkspaces', 'worktreesByRepo'], (state) =>
    worktreeDisplayName(state, worktreeId)
  )
  return (
    <>
      <DeletedPickNote worktreeId={worktreeId} />
      <ProfilePickerItems
        heading={`Browser profile for workspace ${name}`}
        projectDefaultId={projectDefault}
        value={pick ?? PROJECT_DEFAULT_VALUE}
        onPick={(profileId) => requestWorkspaceProfile(worktreeId, profileId)}
      >
        {children}
        <DropdownMenuItem
          onSelect={() =>
            useNewProfileRequests
              .getState()
              .open({ kind: 'new', hostId: LOCAL_PROFILES_HOST, worktreeId })
          }
        >
          <Plus className="size-3.5" />
          New profile for this workspace…
        </DropdownMenuItem>
      </ProfilePickerItems>
    </>
  )
}

/** "Browser profile" in the workspace card's menu; opens the same picker as the address bar chip. */
export function WorkspaceProfileMenuItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled?: boolean
}): React.JSX.Element | null {
  const { usesDesktopProfiles, inherited } = useWorkspaceProfiles(worktreeId)
  const name = useProfileName(inherited ?? 'default')
  // A paired host's pages use that host's own profiles; this computer's picks would not reach them.
  if (!usesDesktopProfiles) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={disabled}>
        <Globe className="size-3.5" />
        Browser profile
        <span className="ml-auto flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
          {inherited ? <ProfileDot profileId={inherited} size="sm" /> : null}
          <span className="max-w-28 truncate">{name}</span>
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-72">
        <WorkspacePickerItems worktreeId={worktreeId} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/** A dot after a workspace card's name, only when the workspace picked a profile of its own. */
export function WorkspaceProfileDot({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element | null {
  // Most cards have no pick; they skip the app-store reads below on every store change.
  const hasPick = useForcaProfiles((state) => worktreeId in state.workspacePicks)
  return hasPick ? <PickedProfileDot worktreeId={worktreeId} /> : null
}

function PickedProfileDot({ worktreeId }: { worktreeId: string }): React.JSX.Element | null {
  const { pick, projectDefault } = useWorkspaceProfiles(worktreeId)
  const name = useProfileName(pick ?? 'default')
  if (!pick || pick === projectDefault) {
    return null
  }
  return (
    <span
      className="ml-1 inline-flex shrink-0 items-center"
      title={`Uses ${name}. Picked for this workspace.`}
    >
      <ProfileDot profileId={pick} size="sm" />
      <span className="sr-only">{`uses ${name}`}</span>
    </span>
  )
}
