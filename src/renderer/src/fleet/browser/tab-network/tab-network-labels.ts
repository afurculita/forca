import type { Translate } from '@/i18n/use-translate'
import type { TabNetworkSpeed } from '../../../../../shared/fleet/tab-network'

/** The menu's and the address bar's name for a speed. */
export function speedLabel(t: Translate, speed: TabNetworkSpeed | null): string {
  switch (speed) {
    case null:
      return t('fleet.tabNetwork.speed.none', 'No limit')
    case 'offline':
      return t('fleet.tabNetwork.speed.offline', 'Offline')
    case 'slow-3g':
      return t('fleet.tabNetwork.speed.slow3g', 'Slow 3G')
    case 'fast-3g':
      return t('fleet.tabNetwork.speed.fast3g', 'Fast 3G')
    case '4g':
      return t('fleet.tabNetwork.speed.4g', '4G')
  }
}
