import { useEffect } from 'react'
import {
  ArrowRightLeft,
  FileSliders,
  FlaskConical,
  Gauge,
  Globe,
  LoaderCircle,
  MonitorSmartphone,
  Moon,
  SlidersHorizontal,
  WifiOff,
  type LucideIcon
} from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { NO_TAB_EMULATION } from '../../../../../shared/fleet/tab-emulation'
import { BROWSER_VIEWPORT_PRESETS } from '../../../../../shared/browser/guest-lifecycle/browser-viewport-presets'
import { fakeLabel } from '../../../../../shared/fleet/tab-fakes'
import { speedLabel } from '../tab-network/tab-network-labels'
import { setTabNetwork, useTabNetwork } from '../tab-network/tab-network-store'
import { emulationLabel, setTabEmulation } from '../tab-network/tab-emulation-labels'
import { openTabHeaders } from '../tab-network/TabHeadersDialog'
import { openTabApiRoutes } from '../tab-network/TabApiRoutesDialog'
import { openTabFakes } from '../tab-network/TabFakesDialog'
import { TabSpeedItems } from '../tab-network/TabSpeedItems'
import { TabEmulationItems } from '../tab-network/TabEmulationItems'
import { stopPublicLink } from '../public-link/PublicLinkMenuItem'
import { syncPublicLinks, usePublicLinks } from '../public-link/public-link-store'
import { closeScreenSizes } from '../screen-sizes/screen-sizes-actions'
import { useScreenSizesView } from '../screen-sizes/screen-sizes-store'
import { fakesLabel, requestLabel, requestTip, routesLabel } from './pill-token-labels'
import { PublicLinkTokenMenu, ScreenSizesTokenMenu } from './PillTokenMenus'

// Forca fork (fleet/plans/dev-pill.md, rule 3): everything that changes how this tab behaves, as
// tokens on the dev pill. Each can be undone with ✕; a click opens its dialog or its options.

export type PillToken = {
  id: 'speed' | 'requests' | 'routes' | 'fakes' | 'toggles' | 'sizes' | 'public'
  Icon: LucideIcon
  spin?: boolean
  label: string
  tooltip: string
  /** The attribute tests and tools find the token by, e.g. `data-forca-tab-speed="slow-3g"`. */
  data: Record<`data-${string}`, string>
  undoLabel: string
  undo: () => void
  /** A dialog to open on click, or the options a click shows. */
  open: { dialog: () => void } | { menu: React.ReactNode }
}

function presetWidth(presetId: string): number | null {
  return BROWSER_VIEWPORT_PRESETS.find((entry) => entry.id === presetId)?.width ?? null
}

/** `port`: the local server's port, for its public link; null on other pages. */
export function usePillTokens(browserPageId: string, port: number | null): PillToken[] {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  const view = useScreenSizesView(browserPageId)
  const link = usePublicLinks((state) => (port === null ? null : (state.links[port] ?? null)))
  useEffect(syncPublicLinks, [])
  const tokens: PillToken[] = []

  if (settings.speed) {
    const speed = speedLabel(t, settings.speed)
    tokens.push({
      id: 'speed',
      Icon: settings.speed === 'offline' ? WifiOff : Gauge,
      label: speed,
      tooltip: t('fleet.devPill.speedTip', 'This tab’s network is set to {{value}}.', {
        value: speed
      }),
      data: { 'data-forca-tab-speed': settings.speed },
      undoLabel: t('fleet.devPill.speedUndo', 'No speed limit'),
      undo: () => void setTabNetwork(browserPageId, { speed: null }),
      open: { menu: <TabSpeedItems browserPageId={browserPageId} /> }
    })
  }
  const routes = routesLabel(t, settings)
  if (routes) {
    tokens.push({
      id: 'routes',
      Icon: ArrowRightLeft,
      label: routes,
      tooltip: t('fleet.tabNetwork.chip.routesTip', 'This tab sends {{list}}. Click to change.', {
        list: settings.apiRoutes.map((route) => `${route.from} → ${route.to}`).join(', ')
      }),
      data: { 'data-forca-tab-routes': '' },
      undoLabel: t('fleet.devPill.routesUndo', 'Remove the API switches'),
      undo: () => void setTabNetwork(browserPageId, { apiRoutes: [] }),
      open: { dialog: () => openTabApiRoutes(browserPageId) }
    })
  }
  const fakes = fakesLabel(t, settings)
  if (fakes) {
    tokens.push({
      id: 'fakes',
      Icon: FlaskConical,
      label: fakes,
      tooltip: t(
        'fleet.tabNetwork.chip.fakesTip',
        'This tab answers {{list}} itself. Click to change.',
        {
          list: settings.fakes.map(fakeLabel).join(', ')
        }
      ),
      data: { 'data-forca-tab-fakes': '' },
      undoLabel: t('fleet.devPill.fakesUndo', 'Turn the fakes off'),
      undo: () => void setTabNetwork(browserPageId, { fakes: [] }),
      open: { dialog: () => openTabFakes(browserPageId) }
    })
  }
  const request = requestLabel(t, settings)
  if (request) {
    tokens.push({
      id: 'requests',
      Icon: FileSliders,
      label: request,
      tooltip: requestTip(t, settings),
      data: { 'data-forca-tab-requests': '' },
      undoLabel: t('fleet.devPill.requestsUndo', 'Remove the headers and flags'),
      undo: () =>
        void setTabNetwork(browserPageId, {
          headers: [],
          disableCache: false,
          bypassServiceWorker: false
        }),
      open: { dialog: () => openTabHeaders(browserPageId) }
    })
  }
  const toggles = emulationLabel(t, settings.emulation)
  if (toggles) {
    tokens.push({
      id: 'toggles',
      Icon: settings.emulation.colorScheme === 'dark' ? Moon : SlidersHorizontal,
      label: toggles,
      tooltip: t('fleet.devPill.togglesTip', 'This tab is shown as: {{list}}.', { list: toggles }),
      data: { 'data-forca-tab-emulation': '' },
      undoLabel: t('fleet.devPill.togglesUndo', 'Turn the page toggles off'),
      undo: () => void setTabEmulation(browserPageId, NO_TAB_EMULATION),
      open: { menu: <TabEmulationItems browserPageId={browserPageId} /> }
    })
  }
  if (view) {
    const size = view.sizes.find((entry) => entry.pageId === browserPageId)
    const width = size ? presetWidth(size.presetId) : null
    tokens.push({
      id: 'sizes',
      Icon: MonitorSmartphone,
      label: width
        ? t('fleet.screenSizes.width', '{{width}} px', { width })
        : t('fleet.screenSizes.chip', 'Screen sizes'),
      tooltip: t('fleet.screenSizes.chipTip', 'Screen sizes: reload or close them'),
      data: { 'data-forca-screen-sizes-chip': width ? String(width) : 'source' },
      undoLabel: t('fleet.screenSizes.close', 'Close the sizes'),
      undo: () => closeScreenSizes(view),
      open: { menu: <ScreenSizesTokenMenu view={view} /> }
    })
  }
  if (link) {
    tokens.push({
      id: 'public',
      Icon: link.status === 'starting' ? LoaderCircle : Globe,
      spin: link.status === 'starting',
      label: t('fleet.publicLink.chip', 'Public'),
      tooltip: t('fleet.publicLink.chipLabel', 'Public link on. Actions'),
      data: { 'data-forca-public-chip': '' },
      undoLabel: t('fleet.publicLink.stop', 'Stop sharing'),
      undo: () => stopPublicLink(link.port),
      open: { menu: <PublicLinkTokenMenu link={link} /> }
    })
  }
  return tokens
}
