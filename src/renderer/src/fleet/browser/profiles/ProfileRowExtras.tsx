import { useState } from 'react'
import { toast } from 'sonner'
import { create } from 'zustand'
import { Button } from '@/components/ui/button'
import { appStoreActions } from '@/store/actions'
import { useTranslate } from '@/i18n/use-translate'
import { translateBrowserSessionProfileLabel } from '@/lib/browser/profiles/browser-session-profile-label'
import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { ProfileDot, useProfileLook } from './ProfileDot'
import { ProfileLookEditor, type ProfileLookDraft } from './ProfileLookEditor'
import { profileDisplayName } from './profile-look'
import { useForcaProfiles } from './profile-store'
import { collectDeleteImpactNow, moveTabsOffDeletedProfile } from './profile-delete-actions'
import { ContainersPanel, useIsLocalProfileRow } from '../containers/ContainersPanel'
import { useContainersOf } from '../containers/container-store'

type RowPanelMode = 'edit' | 'containers' | 'delete'
type RowPanel = { profileId: string; mode: RowPanelMode } | null

const useRowPanel = create<{ panel: RowPanel; toggle: (next: NonNullable<RowPanel>) => void }>(
  (set) => ({
    panel: null,
    toggle: (next) =>
      set((state) => ({
        panel:
          state.panel?.profileId === next.profileId && state.panel.mode === next.mode ? null : next
      }))
  })
)

function useLabel(profile: BrowserSessionProfile): string {
  const look = useForcaProfiles((state) => state.looks[profile.id])
  return profileDisplayName(look, translateBrowserSessionProfileLabel(profile.label, profile.id))
}

/** Settings row: the profile's dot before its name. */
export function ProfileRowDot({ profile }: { profile: BrowserSessionProfile }): React.JSX.Element {
  return <ProfileDot profileId={profile.id} size="lg" />
}

/** Settings row: the profile's name, with the Forca rename applied. */
export function ProfileRowName({ profile }: { profile: BrowserSessionProfile }): React.JSX.Element {
  return <>{useLabel(profile)}</>
}

/** Settings row: quiet Edit, Containers and Delete buttons. */
export function ProfileRowActions({
  profile,
  canDelete,
  disabled
}: {
  profile: BrowserSessionProfile
  canDelete: boolean
  disabled: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const panel = useRowPanel((state) => state.panel)
  const toggle = useRowPanel((state) => state.toggle)
  const showsContainers = useIsLocalProfileRow(profile)
  const containerCount = useContainersOf(profile.id).length
  const open = (mode: RowPanelMode): boolean =>
    panel?.profileId === profile.id && panel.mode === mode
  return (
    <>
      <Button
        type="button"
        variant="ghost-muted"
        size="xs"
        aria-expanded={open('edit')}
        onClick={() => toggle({ profileId: profile.id, mode: 'edit' })}
      >
        Edit
      </Button>
      {showsContainers ? (
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          aria-expanded={open('containers')}
          onClick={() => toggle({ profileId: profile.id, mode: 'containers' })}
        >
          {containerCount > 0 ? `Containers (${containerCount})` : 'Containers'}
        </Button>
      ) : null}
      {canDelete ? (
        <Button
          type="button"
          variant="ghost-muted-destructive"
          size="xs"
          disabled={disabled}
          aria-expanded={open('delete')}
          // Upstream's words for the trash button this replaces, so its translations stay in use.
          title={t('auto.components.settings.BrowserProfileRow.removeProfile', 'Remove profile')}
          onClick={() => toggle({ profileId: profile.id, mode: 'delete' })}
        >
          Delete
        </Button>
      ) : null}
    </>
  )
}

function EditPanel({ profile }: { profile: BrowserSessionProfile }): React.JSX.Element {
  const look = useProfileLook(profile.id)
  const name = useLabel(profile)
  const setLook = useForcaProfiles((state) => state.setLook)
  const close = useRowPanel((state) => state.toggle)
  const [draft, setDraft] = useState<ProfileLookDraft>({ ...look, name })
  const save = (): void => {
    const label = translateBrowserSessionProfileLabel(profile.label, profile.id)
    const trimmed = draft.name.trim()
    setLook(profile.id, {
      color: draft.color,
      emoji: draft.emoji,
      ...(trimmed && trimmed !== label ? { name: trimmed } : {})
    })
    close({ profileId: profile.id, mode: 'edit' })
  }
  return (
    <div className="flex flex-col gap-3">
      <ProfileLookEditor
        draft={draft}
        onChange={setDraft}
        nameDisabled={profile.id === 'default'}
        autoFocusName={profile.id !== 'default'}
        idPrefix={`forca-profile-${profile.id}`}
      />
      <div>
        <Button type="button" size="sm" onClick={save}>
          Done
        </Button>
      </div>
    </div>
  )
}

function DeletePanel({ profile }: { profile: BrowserSessionProfile }): React.JSX.Element {
  const t = useTranslate()
  const name = useLabel(profile)
  const close = useRowPanel((state) => state.toggle)
  const forgetProfile = useForcaProfiles((state) => state.forgetProfile)
  const [busy, setBusy] = useState(false)
  const lines = collectDeleteImpactNow(profile.id)
  const remove = async (): Promise<void> => {
    setBusy(true)
    const ok = await appStoreActions.deleteBrowserSessionProfile(profile.id)
    setBusy(false)
    if (!ok) {
      toast.error(
        t(
          'auto.components.settings.BrowserProfileRow.removeFailed',
          'Could not remove profile "{{value0}}".',
          { value0: name }
        )
      )
      return
    }
    forgetProfile(profile.id, name)
    moveTabsOffDeletedProfile(profile.id)
    close({ profileId: profile.id, mode: 'delete' })
    toast.success(
      t('auto.components.settings.BrowserProfileRow.8e636cae25', 'Profile "{{value0}}" removed.', {
        value0: name
      })
    )
  }
  return (
    <div
      role="alertdialog"
      aria-label={`Delete ${name}`}
      className="rounded-md border border-destructive/50 bg-destructive/5 px-3 py-2.5"
    >
      <p className="text-sm font-medium">Delete “{name}”?</p>
      <ul className="my-1.5 list-disc pl-5 text-xs leading-relaxed text-muted-foreground">
        <li>Its sign-ins, passwords and site data are removed. This cannot be undone.</li>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => void remove()}
        >
          Delete profile
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          autoFocus
          onClick={() => close({ profileId: profile.id, mode: 'delete' })}
        >
          Cancel
        </Button>
      </div>
    </div>
  )
}

/** Settings row: the Edit or Delete panel under the row, when one is open. */
export function ProfileRowPanel({
  profile
}: {
  profile: BrowserSessionProfile
}): React.JSX.Element | null {
  const panel = useRowPanel((state) => state.panel)
  if (panel?.profileId !== profile.id) {
    return null
  }
  return (
    <div className="-mt-1 mb-1 rounded-b-md border border-t-0 border-border/70 px-3 pb-3 pt-3">
      {panel.mode === 'edit' ? (
        <EditPanel profile={profile} />
      ) : panel.mode === 'containers' ? (
        <ContainersPanel profile={profile} />
      ) : (
        <DeletePanel profile={profile} />
      )}
    </div>
  )
}
