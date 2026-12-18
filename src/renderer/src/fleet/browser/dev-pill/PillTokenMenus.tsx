import { Copy, RotateCw, Square, X } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetPublicLink } from '../../../../../shared/fleet/public-link'
import { copyAddress } from '../new-tab/new-tab-open'
import { stopPublicLink } from '../public-link/PublicLinkMenuItem'
import { closeScreenSizes, reloadScreenSizes } from '../screen-sizes/screen-sizes-actions'
import type { ScreenSizesView } from '../screen-sizes/screen-sizes-store'

// Forca fork (LOCAL-282, LOCAL-278, fleet/plans/dev-pill.md): what the dev pill's Public and
// Screen sizes tokens show when clicked. Moved from the old PublicLinkChip and ScreenSizesChip.

function stopTime(expiresAt: number): string {
  return new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function PublicLinkTokenMenu({ link }: { link: FleetPublicLink }): React.JSX.Element {
  const t = useTranslate()
  const starting = link.status === 'starting'
  return (
    <>
      <DropdownMenuLabel className="w-72">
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
        onSelect={() => stopPublicLink(link.port)}
      >
        <Square />
        {t('fleet.publicLink.stop', 'Stop sharing')}
      </DropdownMenuItem>
    </>
  )
}

export function ScreenSizesTokenMenu({ view }: { view: ScreenSizesView }): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <DropdownMenuItem data-forca-screen-sizes-reload="" onSelect={() => reloadScreenSizes(view)}>
        <RotateCw className="size-3.5" />
        {t('fleet.screenSizes.reload', 'Reload all sizes')}
      </DropdownMenuItem>
      <DropdownMenuItem data-forca-screen-sizes-close="" onSelect={() => closeScreenSizes(view)}>
        <X className="size-3.5" />
        {t('fleet.screenSizes.close', 'Close the sizes')}
      </DropdownMenuItem>
    </>
  )
}
