// Forca fork: the words the Google Search page script shows (fleet/plans/essential-sites.md, step 3),
// translated here and handed to the page, which cannot reach the app's translations.
import type { useTranslate } from '@/i18n/use-translate'
import type { GoogleWords } from './google-guest-types'

type Translate = ReturnType<typeof useTranslate>

export function googleWords(t: Translate): GoogleWords {
  return {
    hid: t('fleet.siteTheme.google.hid', 'Hid {{site}}'),
    undo: t('fleet.siteTheme.google.undo', 'Undo'),
    hiddenCount: t('fleet.siteTheme.google.hiddenCount', '{{count}} results from hidden sites'),
    show: t('fleet.siteTheme.google.show', 'Show'),
    hideSite: t('fleet.siteTheme.google.hideSite', 'Hide {{site}} from results')
  }
}
