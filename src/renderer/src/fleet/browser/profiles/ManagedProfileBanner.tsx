import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { parseExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import {
  localBrowserProfiles,
  PROFILE_INHERITANCE_FIELDS,
  tabProfileId
} from './profile-inheritance'
import { useForcaProfiles } from './profile-store'
import { useNewProfileRequests } from './new-profile-request'

/**
 * Asks what a profile Forca made by itself (per-project or per-workspace setting) starts with.
 * A banner, not a dialog: an agent may have opened the tab, and the page must load anyway.
 */
export function ManagedProfileBanner({
  worktreeId,
  sessionProfileId
}: {
  worktreeId: string
  sessionProfileId: string | null
}): React.JSX.Element | null {
  const profileId = tabProfileId({ sessionProfileId })
  const profile = useAppStoreFields(PROFILE_INHERITANCE_FIELDS, (state) =>
    parseExecutionHostId(getExecutionHostIdForWorktree(state, worktreeId))?.kind === 'local'
      ? localBrowserProfiles(state).find((entry) => entry.id === profileId)
      : undefined
  )
  const asked = useForcaProfiles((state) => Boolean(state.askedProfiles[profileId]))
  const markAsked = useForcaProfiles((state) => state.markAsked)
  const [copying, setCopying] = useState(false)
  if (!profile?.owner || asked) {
    return null
  }
  const ownerKind = profile.owner.kind === 'repo' ? 'project' : 'workspace'
  const copyFromDefault = async (): Promise<void> => {
    setCopying(true)
    const result = await window.api.fleet?.browserProfiles.copySignIns({
      fromProfileId: 'default',
      toProfileId: profile.id,
      sites: null
    })
    setCopying(false)
    if (!result?.ok) {
      toast.error(result ? `Sign-ins were not copied: ${result.message}` : 'Copying failed.')
      return
    }
    markAsked(profile.id)
    toast.success(
      `Copied sign-ins for ${result.sites} site${result.sites === 1 ? '' : 's'}. Reload the page to use them.`
    )
  }
  return (
    <div
      role="region"
      aria-label="New profile"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-muted/40 px-3 py-2"
    >
      <div className="min-w-0 text-xs">
        <p className="font-medium text-foreground">This profile is new and signed out.</p>
        <p className="text-muted-foreground">
          Forca made “{profile.label}” for this {ownerKind}. Choose what it starts with, now or
          later in Settings.
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="xs" disabled={copying} onClick={() => void copyFromDefault()}>
          Copy sign-ins from Default
        </Button>
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() =>
            useNewProfileRequests
              .getState()
              .open({ kind: 'existing', profileId: profile.id, name: profile.label })
          }
        >
          More options…
        </Button>
        <Button type="button" size="xs" variant="ghost-muted" onClick={() => markAsked(profile.id)}>
          Keep it empty
        </Button>
      </div>
    </div>
  )
}
