import { useEffect, useState } from 'react'
import { Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { listenOnNetworkCommand } from '../../../../../shared/fleet/phone-qr'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyAddress } from '../new-tab/new-tab-open'
import {
  readPhoneQrView,
  usePhoneQrPrompt,
  type PhoneQrPrompt,
  type PhoneQrView
} from './phone-qr-store'

// Forca fork (LOCAL-281): "Open on your phone…" on the dev badge shows a QR code with this
// Mac's Wi-Fi address and the server's port. A server bound to loopback gets a fix instead.

export function PhoneQrMenuItem({
  browserPageId,
  url,
  port,
  ports,
  kind
}: {
  browserPageId: string
  url: string
  port: WorkspacePort
  ports: readonly WorkspacePort[] | undefined
  kind: string
}): React.JSX.Element {
  const t = useTranslate()
  const ask = usePhoneQrPrompt((state) => state.ask)
  return (
    <DropdownMenuItem
      data-forca-phone-qr=""
      onSelect={() =>
        ask({
          browserPageId,
          pageUrl: url,
          port: port.port,
          protocol: port.protocol === 'https' ? 'https' : 'http',
          bindHosts: (ports ?? [port])
            .filter((entry) => entry.port === port.port)
            .map((entry) => entry.bindHost),
          kind
        })
      }
    >
      <Smartphone />
      {t('fleet.phoneQr.menu', 'Open on your phone…')}
    </DropdownMenuItem>
  )
}

function LoopbackFix({ prompt }: { prompt: PhoneQrPrompt }): React.JSX.Element {
  const t = useTranslate()
  const command = listenOnNetworkCommand(prompt.kind, prompt.port)
  return (
    <div
      data-forca-phone-qr-loopback=""
      className="flex flex-col gap-2 rounded-md border border-status-warning-border bg-status-warning-background p-3 text-[13px] text-status-warning-text"
    >
      <p>
        {t(
          'fleet.phoneQr.loopback',
          'This server only listens on this Mac (127.0.0.1), so a phone cannot reach it.'
        )}
      </p>
      <p>
        {command
          ? t('fleet.phoneQr.fixCommand', 'Start it so it listens on your network, for example:')
          : t(
              'fleet.phoneQr.fixGeneric',
              'Start it so it listens on 0.0.0.0 instead of 127.0.0.1. Most dev servers have a --host option.'
            )}
      </p>
      {command ? (
        <code className="rounded bg-background px-2 py-1 font-mono text-[12px] text-foreground">
          {command}
        </code>
      ) : null}
      <p className="text-[12px]">
        {t(
          'fleet.phoneQr.fixScript',
          'For a package script, add the option after --, like "pnpm dev -- --host". Anyone on the same network can then open it.'
        )}
      </p>
    </div>
  )
}

function ReadyView({ view }: { view: Extract<PhoneQrView, { kind: 'ready' }> }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center gap-3">
      {view.qrDataUrl ? (
        <img
          src={view.qrDataUrl}
          alt={t('fleet.phoneQr.qrAlt', 'QR code for {{address}}', { address: view.address })}
          className="size-48 rounded-md"
          data-forca-phone-qr-image=""
        />
      ) : null}
      <code data-forca-phone-qr-address="" className="break-all font-mono text-[12px]">
        {view.address}
      </code>
      <Button size="sm" variant="outline" onClick={() => copyAddress(view.address)}>
        {t('fleet.phoneQr.copy', 'Copy address')}
      </Button>
      <p className="text-center text-[12px] text-muted-foreground">
        {t(
          'fleet.phoneQr.sameWifi',
          'Your phone must be on the same Wi-Fi as this Mac. If it does not load, allow the server in the macOS firewall.'
        )}
      </p>
    </div>
  )
}

/** The dialog for one page; it sits beside the dev badge, as the badge's menu closes on select. */
export function PhoneQrDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = usePhoneQrPrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const close = usePhoneQrPrompt((state) => state.close)
  const [view, setView] = useState<{ for: PhoneQrPrompt; view: PhoneQrView } | null>(null)
  useEffect(() => {
    if (!prompt) {
      return
    }
    let live = true
    void readPhoneQrView(prompt).then((next) => {
      if (live) {
        setView({ for: prompt, view: next })
      }
    })
    return () => {
      live = false
    }
  }, [prompt])
  const shown: PhoneQrView = view && view.for === prompt ? view.view : { kind: 'loading' }
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-sm" data-forca-phone-qr-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.phoneQr.title', 'Open on your phone')}</DialogTitle>
          <DialogDescription>
            {t('fleet.phoneQr.description', 'A phone on the same Wi-Fi can open this page.')}
          </DialogDescription>
        </DialogHeader>
        {prompt && shown.kind === 'loopback' ? <LoopbackFix prompt={prompt} /> : null}
        {shown.kind === 'offline' ? (
          <p className="text-[13px] text-muted-foreground">
            {t(
              'fleet.phoneQr.offline',
              'This Mac is not on a Wi-Fi or wired network, so there is no address for a phone.'
            )}
          </p>
        ) : null}
        {shown.kind === 'ready' ? <ReadyView view={shown} /> : null}
      </DialogContent>
    </Dialog>
  )
}
