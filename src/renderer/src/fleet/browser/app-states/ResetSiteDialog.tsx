import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import {
  localStateOrigin,
  type FleetOriginResetResult
} from '../../../../../shared/fleet/app-states'

// Forca fork (LOCAL-272): one action on the dev badge that clears this local address's cache,
// service workers and storage, with an option to keep its cookies (the sign-in), then reloads.

type ResetPrompt = { browserPageId: string; pageUrl: string }

const useResetPrompt = create<{
  prompt: ResetPrompt | null
  ask: (prompt: ResetPrompt) => void
  close: () => void
}>((set) => ({
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

/** Opens the reset dialog for a page (the panel tile, the pill's hover row and ⌘K). */
export function askResetSite(prompt: ResetPrompt): void {
  useResetPrompt.getState().ask(prompt)
}

async function resetSite(prompt: ResetPrompt, keepCookies: boolean): Promise<void> {
  const api = window.api.fleet?.devServer.appStates
  if (!api) {
    return
  }
  const result = await api
    .reset(prompt.browserPageId, keepCookies)
    .catch((): FleetOriginResetResult => ({ ok: false, reason: 'failed' }))
  if (!result.ok) {
    toast.error(
      result.reason === 'not-local'
        ? translate('fleet.resetSite.notLocal', 'Only pages served from this Mac can be reset.')
        : translate('fleet.resetSite.failed', 'Resetting the site did not work. Try again.')
    )
    return
  }
  toast.success(
    translate('fleet.resetSite.done', 'Reset {{origin}}', {
      origin: localStateOrigin(prompt.pageUrl) ?? prompt.pageUrl
    })
  )
}

export function ResetSiteMenuItem(props: {
  browserPageId: string
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  const ask = useResetPrompt((state) => state.ask)
  return (
    <DropdownMenuItem
      data-forca-reset-site=""
      onSelect={() => ask({ browserPageId: props.browserPageId, pageUrl: props.url })}
    >
      <Eraser />
      {t('fleet.resetSite.menu', 'Reset this site…')}
    </DropdownMenuItem>
  )
}

function ResetForm({
  onReset,
  onCancel
}: {
  onReset: (keepCookies: boolean) => void
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [keepCookies, setKeepCookies] = useState(false)
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        // The dialog sits inside the address bar's form in React's tree: keep the submit here.
        event.stopPropagation()
        onReset(keepCookies)
      }}
    >
      <label className="flex items-start gap-2 text-[13px]">
        <Checkbox
          className="mt-0.5"
          checked={keepCookies}
          data-forca-reset-keep-cookies=""
          onCheckedChange={(value) => setKeepCookies(value === true)}
        />
        <span>
          {t('fleet.resetSite.keepCookies', 'Keep cookies, so I stay signed in')}
          <span className="block text-[12px] text-muted-foreground">
            {t(
              'fleet.resetSite.keepCookiesHint',
              'A sign-in kept in local storage is still cleared.'
            )}
          </span>
        </span>
      </label>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('fleet.resetSite.cancel', 'Cancel')}
        </Button>
        <Button type="submit" variant="destructive">
          {t('fleet.resetSite.reset', 'Reset and reload')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Asks before clearing, as nothing can bring the data back. Lives beside the dev badge, as its
 * menu closes when "Reset this site…" is picked.
 */
export function ResetSiteDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useResetPrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const close = useResetPrompt((state) => state.close)
  const origin = prompt ? (localStateOrigin(prompt.pageUrl) ?? prompt.pageUrl) : ''
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md" data-forca-reset-site-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.resetSite.title', 'Reset {{origin}}?', { origin })}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.resetSite.body',
              'Clears the cache, service workers, local and session storage, IndexedDB and cookies of this address, then reloads the page. Cookies are shared by every port on the same host. Other sites are not touched.'
            )}
          </DialogDescription>
        </DialogHeader>
        {prompt ? (
          <ResetForm
            key={prompt.pageUrl}
            onCancel={close}
            onReset={(keepCookies) => {
              close()
              void resetSite(prompt, keepCookies)
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
