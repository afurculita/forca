import { SlidersHorizontal } from 'lucide-react'
import {
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { TabEmulationItems } from './TabEmulationItems'

// Forca fork (LOCAL-279): "Page toggles" in the page menu, next to Network: dark or light,
// reduced motion, high contrast and language for this one tab.

export function TabEmulationSubmenu({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-tab-emulation-menu="">
        <SlidersHorizontal className="size-3.5" />
        {t('fleet.tabEmulation.menu', 'Page toggles')}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent data-browser-page-menu-id={browserPageId}>
          <TabEmulationItems browserPageId={browserPageId} />
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
