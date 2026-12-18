import type { Translate } from '@/i18n/use-translate'
import type { FleetTabNetwork } from '../../../../../shared/fleet/tab-network'
import { routeTargetLabel } from '../../../../../shared/fleet/tab-network-routes'
import { fakeLabel } from '../../../../../shared/fleet/tab-fakes'

// Forca fork (LOCAL-273…279, fleet/plans/dev-pill.md): the words on the dev pill's tokens for what
// a tab changes about its requests. Moved from the old TabNetworkChips.

/** `API → localhost:8080`, or null when no API is switched. */
export function routesLabel(t: Translate, settings: FleetTabNetwork): string | null {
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
export function requestLabel(t: Translate, settings: FleetTabNetwork): string | null {
  const count = settings.headers.length
  const parts = [
    count === 1 ? t('fleet.tabNetwork.chip.oneHeader', '1 header') : null,
    count > 1 ? t('fleet.tabNetwork.chip.headers', '{{count}} headers', { count }) : null,
    settings.disableCache ? t('fleet.tabNetwork.chip.noCache', 'no cache') : null,
    settings.bypassServiceWorker ? t('fleet.tabNetwork.chip.noWorker', 'no service worker') : null
  ].filter((part) => part !== null)
  return parts.length > 0 ? parts.join(' · ') : null
}

export function requestTip(t: Translate, settings: FleetTabNetwork): string {
  const names = settings.headers.map((header) => header.name).join(', ')
  return names
    ? t('fleet.tabNetwork.chip.sends', 'This tab sends {{names}} to {{target}}. Click to change.', {
        names,
        target: settings.headersOrigin ?? t('fleet.tabNetwork.chip.everySite', 'every site')
      })
    : t('fleet.tabNetwork.chip.flags', 'This tab changes how it loads. Click to change.')
}

export function fakesLabel(t: Translate, settings: FleetTabNetwork): string | null {
  if (settings.fakes.length === 0) {
    return null
  }
  return settings.fakes.length === 1
    ? t('fleet.tabNetwork.chip.fake', 'Fake {{label}}', { label: fakeLabel(settings.fakes[0]) })
    : t('fleet.tabNetwork.chip.fakes', '{{count}} fakes', { count: settings.fakes.length })
}
