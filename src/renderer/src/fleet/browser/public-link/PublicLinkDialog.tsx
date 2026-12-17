import { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import {
  DEFAULT_PUBLIC_LINK_MINUTES,
  INSTALL_CLOUDFLARED_COMMAND,
  PUBLIC_LINK_MINUTES,
  type FleetPublicLinkStartResult
} from '../../../../../shared/fleet/public-link'
import { usePublicLinks, type PublicLinkPrompt } from './public-link-store'

// Forca fork (LOCAL-282): the confirm step before a local server goes on the internet. It warns
// that anyone with the link can open the app, picks when the link ends, and shows how to install
// cloudflared when it is missing.

function minutesLabel(minutes: number): string {
  return minutes < 60
    ? translate('fleet.publicLink.minutes', '{{count}} min', { count: minutes })
    : translate('fleet.publicLink.hours', '{{count}} h', { count: minutes / 60 })
}

function failureText(result: Exclude<FleetPublicLinkStartResult, { ok: true }>): string {
  if (result.reason === 'missing') {
    return translate('fleet.publicLink.missingShort', 'cloudflared is not installed.')
  }
  const base = translate('fleet.publicLink.failed', 'cloudflared did not give a link.')
  return result.detail ? `${base} ${result.detail}` : base
}

async function share(prompt: PublicLinkPrompt, minutes: number): Promise<string | null> {
  const api = window.api.fleet?.devServer.publicLink
  if (!api) {
    return translate('fleet.publicLink.failed', 'cloudflared did not give a link.')
  }
  const result = await api.start({ port: prompt.port, protocol: prompt.protocol, minutes })
  if (!result.ok) {
    return failureText(result)
  }
  await window.api.ui.writeClipboardText(result.url)
  toast.success(
    translate('fleet.publicLink.copied', 'Public link copied: {{url}}', { url: result.url })
  )
  return null
}

function InstallHint({ onRecheck }: { onRecheck: () => void }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-forca-public-link-missing="" className="flex flex-col gap-2 text-[13px]">
      <p>
        {t(
          'fleet.publicLink.missing',
          'Forca uses cloudflared to make the link, and it is not installed. Install it with Homebrew in a terminal:'
        )}
      </p>
      <code className="rounded bg-muted px-2 py-1 font-mono text-[12px]">
        {INSTALL_CLOUDFLARED_COMMAND}
      </code>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => void window.api.ui.writeClipboardText(INSTALL_CLOUDFLARED_COMMAND)}
        >
          {t('fleet.publicLink.copyCommand', 'Copy command')}
        </Button>
        <Button size="sm" variant="outline" onClick={onRecheck}>
          {t('fleet.publicLink.recheck', 'Check again')}
        </Button>
      </div>
    </div>
  )
}

/** The confirm dialog for one page; it sits beside the dev badge, as the badge's menu closes on select. */
export function PublicLinkDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = usePublicLinks((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const close = usePublicLinks((state) => state.close)
  const [minutes, setMinutes] = useState(DEFAULT_PUBLIC_LINK_MINUTES)
  const [tool, setTool] = useState<{ for: PublicLinkPrompt; found: boolean } | null>(null)
  const [check, setCheck] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!prompt) {
      return
    }
    let live = true
    setError(null)
    void (window.api.fleet?.devServer.publicLink.findTool() ?? Promise.resolve(false)).then(
      (found) => live && setTool({ for: prompt, found })
    )
    return () => {
      live = false
    }
  }, [prompt, check])
  const found = tool && tool.for === prompt ? tool.found : null

  const confirm = (): void => {
    if (!prompt) {
      return
    }
    setBusy(true)
    setError(null)
    void share(prompt, minutes).then((failure) => {
      setBusy(false)
      if (failure) {
        setError(failure)
      } else {
        close()
      }
    })
  }

  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent className="sm:max-w-md" data-forca-public-link-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.publicLink.title', 'Share a public link')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.publicLink.description',
              'Puts port {{port}} on the internet through a free Cloudflare tunnel. No Cloudflare account is needed.',
              { port: prompt?.port ?? '' }
            )}
          </DialogDescription>
        </DialogHeader>
        <div
          data-forca-public-link-warning=""
          className="flex gap-2 rounded-md border border-status-warning-border bg-status-warning-background p-3 text-[13px] text-status-warning-text"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>
            {t(
              'fleet.publicLink.warning',
              'Anyone with the link can open this app while it is shared, and use it as you would. Do not share it if the app shows private data or has no login.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-muted-foreground">
            {t('fleet.publicLink.stopAfter', 'Stop after')}
          </span>
          {PUBLIC_LINK_MINUTES.map((choice) => (
            <Button
              key={choice}
              size="sm"
              variant={choice === minutes ? 'secondary' : 'ghost'}
              aria-pressed={choice === minutes}
              data-forca-public-link-minutes={choice}
              onClick={() => setMinutes(choice)}
            >
              {minutesLabel(choice)}
            </Button>
          ))}
        </div>
        {found === false ? <InstallHint onRecheck={() => setCheck((n) => n + 1)} /> : null}
        {error ? (
          <p data-forca-public-link-error="" className="text-[13px] text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={close}>
            {t('fleet.publicLink.cancel', 'Cancel')}
          </Button>
          <Button data-forca-public-link-confirm="" disabled={busy || !found} onClick={confirm}>
            {busy
              ? t('fleet.publicLink.startingButton', 'Starting…')
              : t('fleet.publicLink.confirm', 'Share publicly')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
