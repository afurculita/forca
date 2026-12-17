import { ArrowRightLeft, FileSliders, FlaskConical, Gauge, ListTree } from 'lucide-react'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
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
import { openTabHeaders } from './TabHeadersDialog'
import { openTabApiRoutes } from './TabApiRoutesDialog'
import { openTabFakes } from './TabFakesDialog'
import { openTabRequests } from './tab-requests-store'
import { TabEmulationSubmenu } from './TabEmulationSubmenu'
import { ScreenSizesMenuItem } from '../screen-sizes/ScreenSizesMenuItem'

// Forca fork (LOCAL-273, LOCAL-276, LOCAL-277, LOCAL-274): "Network" in the page menu, next to
// Viewport Size: slow this one tab or take it offline, add request headers, skip its cache, switch
// its API, see its requests and fake their answers. Page toggles (LOCAL-279) follow it.

const NO_LIMIT_VALUE = 'none'

export function TabNetworkSubmenu({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  return (
    <>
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
                <DropdownMenuRadioItem
                  key={speed}
                  value={speed}
                  data-forca-tab-speed-option={speed}
                >
                  {speedLabel(t, speed)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={settings.disableCache}
              data-forca-tab-disable-cache-item=""
              onCheckedChange={(checked) =>
                void setTabNetwork(browserPageId, { disableCache: checked === true })
              }
            >
              {t('fleet.tabHeaders.disableCache', 'Disable cache')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={settings.bypassServiceWorker}
              onCheckedChange={(checked) =>
                void setTabNetwork(browserPageId, { bypassServiceWorker: checked === true })
              }
            >
              {t('fleet.tabHeaders.bypassServiceWorker', 'Bypass the service worker')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem
              data-forca-tab-headers-item=""
              onSelect={() => openTabHeaders(browserPageId)}
            >
              <FileSliders className="size-3.5" />
              {settings.headers.length > 0
                ? t('fleet.tabNetwork.editHeaders', 'Extra headers ({{count}})…', {
                    count: settings.headers.length
                  })
                : t('fleet.tabNetwork.addHeaders', 'Extra headers…')}
            </DropdownMenuItem>
            <DropdownMenuItem
              data-forca-tab-routes-item=""
              onSelect={() => openTabApiRoutes(browserPageId)}
            >
              <ArrowRightLeft className="size-3.5" />
              {settings.apiRoutes.length > 0
                ? t('fleet.tabNetwork.editRoutes', 'Switch API ({{count}})…', {
                    count: settings.apiRoutes.length
                  })
                : t('fleet.tabNetwork.addRoutes', 'Switch API…')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              data-forca-tab-requests-item=""
              onSelect={() => openTabRequests(browserPageId)}
            >
              <ListTree className="size-3.5" />
              {t('fleet.tabNetwork.requests', 'Requests…')}
            </DropdownMenuItem>
            <DropdownMenuItem
              data-forca-tab-fakes-item=""
              onSelect={() => openTabFakes(browserPageId)}
            >
              <FlaskConical className="size-3.5" />
              {settings.fakes.length > 0
                ? t('fleet.tabNetwork.editFakes', 'Fake responses ({{count}} on)…', {
                    count: settings.fakes.length
                  })
                : t('fleet.tabNetwork.addFakes', 'Fake responses…')}
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuPortal>
      </DropdownMenuSub>
      {/* LOCAL-279: color scheme, motion, contrast and language sit right below. */}
      <TabEmulationSubmenu browserPageId={browserPageId} />
      {/* LOCAL-278: the page at several widths, side by side. */}
      <ScreenSizesMenuItem browserPageId={browserPageId} />
    </>
  )
}
