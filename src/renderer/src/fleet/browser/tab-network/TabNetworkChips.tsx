import {
  ArrowRightLeft,
  FileSliders,
  FlaskConical,
  Gauge,
  SlidersHorizontal,
  WifiOff
} from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import type { FleetTabNetwork } from '../../../../../shared/fleet/tab-network'
import { speedLabel } from './tab-network-labels'
import { setTabNetwork, useTabNetwork } from './tab-network-store'
import { TabHeadersDialog, openTabHeaders } from './TabHeadersDialog'
import { TabApiRoutesDialog, openTabApiRoutes } from './TabApiRoutesDialog'
import { routeTargetLabel } from '../../../../../shared/fleet/tab-network-routes'
import { fakeLabel } from '../../../../../shared/fleet/tab-fakes'
import { TabFakesDialog, openTabFakes } from './TabFakesDialog'
import { TabRequestsDialog } from './TabRequestsDialog'
import { TabReplayDialog } from './TabReplayDialog'
import { emulationLabel, setTabEmulation } from './tab-emulation-labels'
import { NO_TAB_EMULATION } from '../../../../../shared/fleet/tab-emulation'
import { ScreenSizesChip } from '../screen-sizes/ScreenSizesChip'

// Forca fork (LOCAL-273, LOCAL-276, LOCAL-277, LOCAL-274, LOCAL-279): what this tab changes about its
// requests shows in the address bar, in warning colours, so nobody forgets it is on.

// Shaped like the dev badge beside it, so the two read as one group.
const CHIP_CLASS =
  'flex shrink-0 items-center gap-1 rounded-full border border-status-warning-border bg-status-warning-background px-2 py-px text-[11px] text-status-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function Chip({
  tooltip,
  onClick,
  data,
  children
}: {
  tooltip: string
  onClick: () => void
  data: Record<`data-${string}`, string>
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          {...data}
          className={CHIP_CLASS}
          aria-label={tooltip}
          onClick={onClick}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

/** `API → localhost:8080`, or null when no API is switched. */
function routesLabel(t: Translate, settings: FleetTabNetwork): string | null {
  const routes = settings.apiRoutes
  if (routes.length === 0) {
    return null
  }
  return routes.length === 1
    ? t('fleet.tabNetwork.chip.route', 'API → {{target}}', {
        target: routeTargetLabel(routes[0].to)
      })
    : t('fleet.tabNetwork.chip.routes', '{{count}} API switches', { count: routes.length })
}

/** `2 headers · no cache`, or null when no header or flag is on. */
function requestLabel(t: Translate, settings: FleetTabNetwork): string | null {
  const count = settings.headers.length
  const parts = [
    count === 1 ? t('fleet.tabNetwork.chip.oneHeader', '1 header') : null,
    count > 1 ? t('fleet.tabNetwork.chip.headers', '{{count}} headers', { count }) : null,
    settings.disableCache ? t('fleet.tabNetwork.chip.noCache', 'no cache') : null,
    settings.bypassServiceWorker ? t('fleet.tabNetwork.chip.noWorker', 'no service worker') : null
  ].filter((part) => part !== null)
  return parts.length > 0 ? parts.join(' · ') : null
}

export function TabNetworkChips({
  browserPageId,
  url
}: {
  browserPageId: string
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  const speed = settings.speed ? speedLabel(t, settings.speed) : null
  const request = requestLabel(t, settings)
  const routes = routesLabel(t, settings)
  const toggles = emulationLabel(t, settings.emulation)
  const names = settings.headers.map((header) => header.name).join(', ')
  return (
    <span
      className="flex shrink-0 items-center gap-1 empty:hidden"
      // The address field focuses its input on any press; the chips and dialog keep their own.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {speed ? (
        <Chip
          data={{ 'data-forca-tab-speed': settings.speed ?? '' }}
          tooltip={t(
            'fleet.tabNetwork.chip.speed',
            'This tab’s network is set to {{value}}. Click for no limit.',
            { value: speed }
          )}
          onClick={() => void setTabNetwork(browserPageId, { speed: null })}
        >
          {settings.speed === 'offline' ? (
            <WifiOff className="size-3" />
          ) : (
            <Gauge className="size-3" />
          )}
          {speed}
        </Chip>
      ) : null}
      {request ? (
        <Chip
          data={{ 'data-forca-tab-requests': '' }}
          tooltip={
            names
              ? t(
                  'fleet.tabNetwork.chip.sends',
                  'This tab sends {{names}} to {{target}}. Click to change.',
                  {
                    names,
                    target:
                      settings.headersOrigin ?? t('fleet.tabNetwork.chip.everySite', 'every site')
                  }
                )
              : t('fleet.tabNetwork.chip.flags', 'This tab changes how it loads. Click to change.')
          }
          onClick={() => openTabHeaders(browserPageId)}
        >
          <FileSliders className="size-3" />
          {request}
        </Chip>
      ) : null}
      {routes ? (
        <Chip
          data={{ 'data-forca-tab-routes': '' }}
          tooltip={t(
            'fleet.tabNetwork.chip.routesTip',
            'This tab sends {{list}}. Click to change.',
            {
              list: settings.apiRoutes.map((route) => `${route.from} → ${route.to}`).join(', ')
            }
          )}
          onClick={() => openTabApiRoutes(browserPageId)}
        >
          <ArrowRightLeft className="size-3" />
          {routes}
        </Chip>
      ) : null}
      {settings.fakes.length > 0 ? (
        <Chip
          data={{ 'data-forca-tab-fakes': '' }}
          tooltip={t(
            'fleet.tabNetwork.chip.fakesTip',
            'This tab answers {{list}} itself. Click to change.',
            { list: settings.fakes.map(fakeLabel).join(', ') }
          )}
          onClick={() => openTabFakes(browserPageId)}
        >
          <FlaskConical className="size-3" />
          <span className="max-w-48 truncate">
            {settings.fakes.length === 1
              ? t('fleet.tabNetwork.chip.fake', 'Fake {{label}}', {
                  label: fakeLabel(settings.fakes[0])
                })
              : t('fleet.tabNetwork.chip.fakes', '{{count}} fakes', {
                  count: settings.fakes.length
                })}
          </span>
        </Chip>
      ) : null}
      {toggles ? (
        <Chip
          data={{ 'data-forca-tab-emulation': '' }}
          tooltip={t(
            'fleet.tabEmulation.chip.tip',
            'This tab is shown as: {{list}}. Click to turn these off.',
            { list: toggles }
          )}
          onClick={() => void setTabEmulation(browserPageId, NO_TAB_EMULATION)}
        >
          <SlidersHorizontal className="size-3" />
          <span className="max-w-48 truncate">{toggles}</span>
        </Chip>
      ) : null}
      {/* LOCAL-278: which width this page of a "Screen sizes" view shows. */}
      <ScreenSizesChip browserPageId={browserPageId} />
      <TabHeadersDialog browserPageId={browserPageId} url={url} />
      <TabRequestsDialog browserPageId={browserPageId} />
      <TabFakesDialog browserPageId={browserPageId} />
      <TabReplayDialog browserPageId={browserPageId} />
      <TabApiRoutesDialog browserPageId={browserPageId} />
    </span>
  )
}
