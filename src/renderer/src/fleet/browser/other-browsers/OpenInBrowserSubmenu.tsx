import { useEffect, useState } from 'react'
import { AppWindow } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetOtherBrowser } from '../../../../../shared/fleet/other-browsers'
import { loadOtherBrowsers, openInOtherBrowser } from './other-browsers-actions'

// Forca fork (LOCAL-283): "Open in" › Safari, Firefox, … in the page menu, under "Open in
// default browser". Hidden when no other browser is installed or this platform cannot list them.

export function OpenInBrowserSubmenu({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const [browsers, setBrowsers] = useState<FleetOtherBrowser[]>([])
  useEffect(() => {
    let live = true
    void loadOtherBrowsers().then((list) => {
      if (live) {
        setBrowsers(list)
      }
    })
    return () => {
      live = false
    }
  }, [])
  if (browsers.length === 0) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-open-in-browser-menu="">
        <AppWindow className="size-3.5" />
        {t('fleet.otherBrowsers.menu', 'Open in')}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent data-browser-page-menu-id={browserPageId}>
          {browsers.map((browser) => (
            <DropdownMenuItem
              key={browser.id}
              data-forca-open-in-browser={browser.id}
              onSelect={() => void openInOtherBrowser(browserPageId, browser)}
            >
              {browser.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
