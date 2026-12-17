import { getIntlLocale } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { TabEmulation } from '../../../../../shared/fleet/tab-emulation'
import { setTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-279): names for a tab's page toggles, and the one call that changes them.

/** `German (Germany)` for `de-DE`, in the app's own language; the tag itself if Intl has no name. */
export function localeLabel(locale: string): string {
  try {
    return new Intl.DisplayNames([getIntlLocale()], { type: 'language' }).of(locale) ?? locale
  } catch {
    return locale
  }
}

/** `Dark · reduced motion · de-DE`, or null when no toggle is on. */
export function emulationLabel(t: Translate, emulation: TabEmulation): string | null {
  const parts = [
    emulation.colorScheme === 'dark' ? t('fleet.tabEmulation.dark', 'Dark') : null,
    emulation.colorScheme === 'light' ? t('fleet.tabEmulation.light', 'Light') : null,
    emulation.reducedMotion ? t('fleet.tabEmulation.chip.motion', 'reduced motion') : null,
    emulation.forcedColors ? t('fleet.tabEmulation.chip.contrast', 'high contrast') : null,
    emulation.locale
  ].filter((part) => part !== null)
  return parts.length > 0 ? parts.join(' · ') : null
}

export function setTabEmulation(browserPageId: string, emulation: TabEmulation): Promise<boolean> {
  return setTabNetwork(browserPageId, { emulation })
}
