import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import {
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { ProfileLookEditor, type ProfileLookDraft } from './ProfileLookEditor'
import { CopySignInsChoice, NewProfileStartOptions } from './NewProfileStartOptions'
import { useProfileLook } from './ProfileDot'
import { submitNewProfile } from './new-profile-create'
import { useNewProfileRequests, type NewProfileTarget } from './new-profile-request'
import { useForcaProfiles, type ProfileStart } from './profile-store'
import { worktreeDisplayName } from './workspace-name'

function NewProfileForm({
  target,
  onDone
}: {
  target: NewProfileTarget
  onDone: () => void
}): React.JSX.Element {
  const existingLook = useProfileLook(target.kind === 'existing' ? target.profileId : '')
  const workspaceName = useAppStoreFields(['folderWorkspaces', 'worktreesByRepo'], (state) =>
    target.kind === 'new' && target.worktreeId
      ? worktreeDisplayName(state, target.worktreeId)
      : null
  )
  const lastStart = useForcaProfiles((state) => state.lastStart)
  // Copying and importing fill this computer's own jars; other hosts' profiles start empty.
  // Settings mirrors one host's list by reference; when it is this computer's, Settings shows local.
  const settingsShowsLocal = useAppStoreFields(
    ['browserSessionProfiles', 'browserSessionProfilesByHostId'],
    (state) =>
      state.browserSessionProfiles === state.browserSessionProfilesByHostId[LOCAL_EXECUTION_HOST_ID]
  )
  const local =
    target.kind === 'existing' ||
    (target.hostId === null
      ? settingsShowsLocal
      : parseExecutionHostId(target.hostId)?.kind === 'local')
  const [draft, setDraft] = useState<ProfileLookDraft>(() =>
    target.kind === 'existing'
      ? { ...existingLook, name: target.name }
      : { name: workspaceName ?? '', color: '#0ea5e9', emoji: '🧭' }
  )
  const [start, setStart] = useState<ProfileStart>(local ? lastStart : 'empty')
  const [copyFrom, setCopyFrom] = useState('default')
  const [sites, setSites] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    if (!draft.name.trim() || busy) {
      return
    }
    setBusy(true)
    const ok = await submitNewProfile(target, {
      draft,
      start,
      copyFromProfileId: copyFrom,
      sites
    })
    setBusy(false)
    if (ok) {
      onDone()
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>
          {target.kind === 'new' ? 'New browser profile' : `Set up “${target.name}”`}
        </DialogTitle>
        <DialogDescription>
          {target.kind === 'existing'
            ? 'Forca made this profile for you. Choose what it starts with.'
            : workspaceName
              ? `For workspace ${workspaceName}. You can use it in other places later.`
              : 'You can use it in any project or workspace.'}
        </DialogDescription>
      </DialogHeader>
      <ProfileLookEditor draft={draft} onChange={setDraft} autoFocusName idPrefix="forca-new" />
      {local ? (
        <NewProfileStartOptions
          start={start}
          last={lastStart}
          onStartChange={setStart}
          copyChoice={
            <CopySignInsChoice
              fromProfileId={copyFrom}
              onFromChange={(profileId) => {
                setCopyFrom(profileId)
                setSites(null)
              }}
              sites={sites}
              onSitesChange={setSites}
            />
          }
        />
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!draft.name.trim() || busy}>
          {busy ? 'Working…' : target.kind === 'new' ? 'Create profile' : 'Apply'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function NewProfileDialogFrame({
  target,
  onClose
}: {
  target: NewProfileTarget | null
  onClose: () => void
}): React.JSX.Element {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        {target ? <NewProfileForm target={target} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  )
}

/** The new-profile dialog the picker and the banner open; mounted once in the app. */
export function HostedNewProfileDialog(): React.JSX.Element {
  const target = useNewProfileRequests((state) => state.target)
  const close = useNewProfileRequests((state) => state.close)
  return <NewProfileDialogFrame target={target} onClose={close} />
}

/** Settings' "Add profile": same props as upstream's dialog, which it replaces. */
export function ForcaNewProfileDialog({
  hostId,
  onClose
}: {
  hostId: ExecutionHostId | null
  onClose: () => void
}): React.JSX.Element {
  return (
    <NewProfileDialogFrame
      target={hostId === null ? null : { kind: 'new', hostId, worktreeId: null }}
      onClose={onClose}
    />
  )
}
