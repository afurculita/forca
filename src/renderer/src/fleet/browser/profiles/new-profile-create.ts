import { toast } from 'sonner'
import { useAppStore } from '@/store'
import type { ProfileLookDraft } from './ProfileLookEditor'
import { useForcaProfiles, type ProfileStart } from './profile-store'
import { useNewProfileRequests, type NewProfileTarget } from './new-profile-request'
import { requestWorkspaceProfile } from './workspace-switch'

export type NewProfileForm = {
  draft: ProfileLookDraft
  start: ProfileStart
  copyFromProfileId: string
  /** Null copies every site. */
  sites: string[] | null
}

async function copySignIns(form: NewProfileForm, profileId: string): Promise<string> {
  const api = window.api.fleet?.browserProfiles
  if (!api) {
    return 'Copying sign-ins is not available here.'
  }
  const result = await api.copySignIns({
    fromProfileId: form.copyFromProfileId,
    toProfileId: profileId,
    sites: form.sites
  })
  if (!result.ok) {
    return `Sign-ins were not copied: ${result.message}`
  }
  return `Copied sign-ins for ${result.sites} site${result.sites === 1 ? '' : 's'}.`
}

/** Makes the profile (or takes Forca's own), saves its look, then fills it as asked. */
export async function submitNewProfile(
  target: NewProfileTarget,
  form: NewProfileForm
): Promise<boolean> {
  const forca = useForcaProfiles.getState()
  forca.setLastStart(form.start)
  const name = form.draft.name.trim()
  let profileId: string
  if (target.kind === 'existing') {
    profileId = target.profileId
  } else {
    const created = await useAppStore
      .getState()
      .createBrowserSessionProfile('isolated', name, target.hostId ?? undefined)
    if (!created) {
      toast.error('Could not make the profile.')
      return false
    }
    profileId = created.id
  }
  const renamed = target.kind === 'existing' && name && name !== target.name
  forca.setLook(profileId, {
    color: form.draft.color,
    emoji: form.draft.emoji,
    ...(renamed ? { name } : {})
  })
  forca.markAsked(profileId)
  let detail = 'It starts empty.'
  if (form.start === 'copy') {
    detail = await copySignIns(form, profileId)
  } else if (form.start === 'import') {
    detail = 'Choose what to import.'
    useNewProfileRequests.getState().setImportProfileId(profileId)
  }
  toast.success(`${target.kind === 'new' ? 'Created' : 'Set up'} “${name || 'profile'}”. ${detail}`)
  if (target.kind === 'new' && target.worktreeId) {
    requestWorkspaceProfile(target.worktreeId, profileId)
  }
  return true
}
