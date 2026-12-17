import { Gauge } from 'lucide-react'
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { TAB_NETWORK_SPEEDS, isTabNetworkSpeed } from '../../../../../shared/fleet/tab-network'
import { speedLabel } from './tab-network-labels'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-273): "Network" in the page menu, next to Viewport Size: slow this one tab
// to a phone network, or take it offline.

const NO_LIMIT_VALUE = 'none'

export function TabNetworkSubmenu({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-tab-network-menu="">
        <Gauge className="size-3.5" />
        {t('fleet.tabNetwork.menu', 'Network')}
        {settings.speed ? (
          <span className="ml-auto pl-2 text-xs text-muted-foreground">
            {speedLabel(t, settings.speed)}
          </span>
        ) : null}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent data-browser-page-menu-id={browserPageId}>
          {/* Radix values are strings, so "no limit" is a word, not null. */}
          <DropdownMenuRadioGroup
            value={settings.speed ?? NO_LIMIT_VALUE}
            onValueChange={(value) =>
              void setTabNetwork(browserPageId, {
                speed: isTabNetworkSpeed(value) ? value : null
              })
            }
          >
            <DropdownMenuRadioItem value={NO_LIMIT_VALUE} data-forca-tab-speed-option="none">
              {speedLabel(t, null)}
            </DropdownMenuRadioItem>
            <DropdownMenuSeparator />
            {TAB_NETWORK_SPEEDS.map((speed) => (
              <DropdownMenuRadioItem key={speed} value={speed} data-forca-tab-speed-option={speed}>
                {speedLabel(t, speed)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
