import { useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import {
  MAX_STATE_NAME_LENGTH,
  localStateOrigin,
  normalizeStateName
} from '../../../../../shared/fleet/app-states'
import { saveAppState, useSaveStatePrompt } from './app-states-actions'

function SaveForm({
  browserPageId,
  onDone
}: {
  browserPageId: string
  onDone: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const valid = normalizeStateName(name) !== null
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        // The dialog sits inside the address bar's form in React's tree: its submit must not
        // reach that form, which would load the bar's address.
        event.stopPropagation()
        if (!valid || saving) {
          return
        }
        setSaving(true)
        void saveAppState(browserPageId, name).then((saved) => {
          setSaving(false)
          if (saved) {
            onDone()
          }
        })
      }}
    >
      <Input
        autoFocus
        value={name}
        maxLength={MAX_STATE_NAME_LENGTH}
        placeholder={t('fleet.appStates.namePlaceholder', 'admin logged in')}
        aria-label={t('fleet.appStates.nameLabel', 'Name')}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="flex gap-2 rounded-md bg-status-warning-background px-2.5 py-2 text-[12px] text-status-warning-text">
        <ShieldAlert className="mt-px size-3.5 shrink-0" />
        <span>
          {t(
            'fleet.appStates.secretWarning',
            'This saves sign-in cookies. Anyone with them can act as you on this app. Forca keeps them on this Mac only, readable only by you, and never sends them anywhere.'
          )}
        </span>
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('fleet.appStates.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={!valid || saving}>
          {t('fleet.appStates.save', 'Save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Forca fork (LOCAL-270): asks for a name, then saves the page's cookies and storage under it.
 * Lives beside the dev badge, as its menu closes when "Save current state…" is picked.
 */
export function SaveAppStateDialog({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element {
  const t = useTranslate()
  const prompt = useSaveStatePrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const close = useSaveStatePrompt((state) => state.close)
  const origin = prompt ? (localStateOrigin(prompt.pageUrl) ?? prompt.pageUrl) : ''
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-sm" data-forca-save-state-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.appStates.saveTitle', 'Save app state')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.appStates.saveBody',
              'Saves the cookies, local storage and session storage of {{origin}}, so you can come back to them later. Cookies are shared by every port on the same host.',
              { origin }
            )}
          </DialogDescription>
        </DialogHeader>
        {prompt ? (
          <SaveForm key={prompt.pageUrl} browserPageId={browserPageId} onDone={close} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
