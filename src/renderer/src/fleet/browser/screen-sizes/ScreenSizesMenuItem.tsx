import { MonitorSmartphone } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { openScreenSizes } from './screen-sizes-actions'
import { useScreenSizesView } from './screen-sizes-store'

// Forca fork (LOCAL-278): "Screen sizes side by side" in the page menu, next to Viewport Size.

export function ScreenSizesMenuItem({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element {
  const t = useTranslate()
  const inView = useScreenSizesView(browserPageId) !== null
  return (
    <DropdownMenuItem
      data-forca-screen-sizes-item=""
      disabled={inView}
      onSelect={() => openScreenSizes(browserPageId)}
    >
      <MonitorSmartphone className="size-3.5" />
      {t('fleet.screenSizes.open', 'Screen sizes side by side')}
    </DropdownMenuItem>
  )
}
