import { useEffect, useState } from 'react'
import { Copy, Globe, LoaderCircle, Square } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyAddress } from '../new-tab/new-tab-open'
import { syncPublicLinks, usePublicLinks } from './public-link-store'

// Forca fork (LOCAL-282): "Share public link…" in the dev badge menu, and the Public chip shown
// beside the badge while a tunnel for the page's port is up.

export function stopPublicLink(port: number): void {
  void window.api.fleet?.devServer.publicLink.stop(port)
}

export function PublicLinkMenuItem({
  browserPageId,
  port
}: {
  browserPageId: string
  port: WorkspacePort
}): React.JSX.Element {
  const t = useTranslate()
  const ask = usePublicLinks((state) => state.ask)
  const url = usePublicLinks((state) => state.links[port.port]?.url ?? null)
  if (url) {
    return (
      <DropdownMenuItem data-forca-public-link="" onSelect={() => copyAddress(url)}>
        <Globe />
        {t('fleet.publicLink.copyMenu', 'Copy public link')}
      </DropdownMenuItem>
    )
  }
  return (
    <DropdownMenuItem
      data-forca-public-link=""
      onSelect={() =>
        ask({
          browserPageId,
          port: port.port,
          protocol: port.protocol === 'https' ? 'https' : 'http'
        })
      }
    >
      <Globe />
      {t('fleet.publicLink.menu', 'Share public link…')}
    </DropdownMenuItem>
  )
}

function stopTime(expiresAt: number): string {
  return new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function PublicLinkChip({ port }: { port: number }): React.JSX.Element | null {
  const t = useTranslate()
  const link = usePublicLinks((state) => state.links[port] ?? null)
  const [open, setOpen] = useState(false)
  useEffect(syncPublicLinks, [])
  if (!link) {
    return null
  }
  const starting = link.status === 'starting'
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-forca-public-chip=""
          aria-label={t('fleet.publicLink.chipLabel', 'Public link on. Actions')}
          className={cn(
            'mr-1 flex shrink-0 items-center gap-1 rounded-full border border-status-warning-border bg-status-warning-background px-2 py-px text-[11px] font-medium text-status-warning-text',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          )}
        >
          {starting ? (
            <LoaderCircle className="size-3 animate-spin" />
          ) : (
            <Globe className="size-3" />
          )}
          {t('fleet.publicLink.chip', 'Public')}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="bottom" sideOffset={6} className="w-72">
        <DropdownMenuLabel>
          <span className="block text-foreground">
            {starting
              ? t('fleet.publicLink.starting', 'Starting the tunnel…')
              : t('fleet.publicLink.onTitle', 'Anyone with this link can open the app')}
          </span>
          {link.url ? (
            <span
              data-forca-public-chip-url=""
              className="mt-0.5 block break-all font-mono font-normal text-muted-foreground"
            >
              {link.url}
            </span>
          ) : null}
          <span className="mt-0.5 block font-normal text-muted-foreground">
            {t('fleet.publicLink.stopsAt', 'Stops at {{time}}', { time: stopTime(link.expiresAt) })}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {link.url ? (
          <DropdownMenuItem
            data-forca-public-chip-copy=""
            onSelect={() => link.url && copyAddress(link.url)}
          >
            <Copy />
            {t('fleet.publicLink.copy', 'Copy link')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          data-forca-public-chip-stop=""
          variant="destructive"
          onSelect={() => stopPublicLink(port)}
        >
          <Square />
          {t('fleet.publicLink.stop', 'Stop sharing')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
