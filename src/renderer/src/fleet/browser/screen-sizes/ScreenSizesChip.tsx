import { MonitorSmartphone, RotateCw, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { BROWSER_VIEWPORT_PRESETS } from '../../../../../shared/browser/guest-lifecycle/browser-viewport-presets'
import { closeScreenSizes, reloadScreenSizes } from './screen-sizes-actions'
import { useScreenSizesView } from './screen-sizes-store'

// Forca fork (LOCAL-278): on each page of a "Screen sizes" view, the address bar says which width
// it shows, and its menu reloads every size or closes them.

const CHIP_CLASS =
  'flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2 py-px text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function presetWidth(presetId: string): number | null {
  return BROWSER_VIEWPORT_PRESETS.find((entry) => entry.id === presetId)?.width ?? null
}

export function ScreenSizesChip({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const view = useScreenSizesView(browserPageId)
  if (!view) {
    return null
  }
  const size = view.sizes.find((entry) => entry.pageId === browserPageId)
  const width = size ? presetWidth(size.presetId) : null
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-forca-screen-sizes-chip={width ?? 'source'}
          className={CHIP_CLASS}
          aria-label={t('fleet.screenSizes.chipTip', 'Screen sizes: reload or close them')}
        >
          <MonitorSmartphone className="size-3" />
          {width
            ? t('fleet.screenSizes.width', '{{width}} px', { width })
            : t('fleet.screenSizes.chip', 'Screen sizes')}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          data-forca-screen-sizes-reload=""
          onSelect={() => reloadScreenSizes(view)}
        >
          <RotateCw className="size-3.5" />
          {t('fleet.screenSizes.reload', 'Reload all sizes')}
        </DropdownMenuItem>
        <DropdownMenuItem data-forca-screen-sizes-close="" onSelect={() => closeScreenSizes(view)}>
          <X className="size-3.5" />
          {t('fleet.screenSizes.close', 'Close the sizes')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
