import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'

export const getReadingSettingsTitle = (t: Translate = translate): string =>
  t('fleet.reading.settings.title', 'Reading view')

/** Forca fork: one search entry per row of Settings › Browser › Reading view. */
export const getReadingSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      enabled: {
        targetSectionId: 'reading-enabled',
        title: translate('fleet.reading.settings.enabled', 'Reading view'),
        description: translate(
          'fleet.reading.settings.enabledDescription',
          'The 📖 in the address bar and ⌥R show a page as a clean article.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.reading.settings.searchReader', 'reader'),
          ...translateSearchKeyword('fleet.reading.settings.searchArticle', 'article')
        ]
      },
      shaping: {
        targetSectionId: 'reading-shaping',
        title: translate('fleet.reading.settings.shaping', 'Arrange pages for reading'),
        description: translate(
          'fleet.reading.settings.shapingDescription',
          'A fast model picks the layout, a short summary and what to fold. Off: the view uses only the page’s own text and sends nothing. Simpler and Ask still work when you use them.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.reading.settings.searchSummary', 'summary'),
          ...translateSearchKeyword('fleet.reading.settings.searchLayout', 'layout')
        ]
      },
      wikiPeeks: {
        targetSectionId: 'reading-wiki-peeks',
        title: translate('fleet.reading.settings.wikiPeeks', 'Wiki link previews'),
        description: translate(
          'fleet.reading.settings.wikiPeeksDescription',
          'On Wikipedia and other wikis, hovering a link shows the article’s first lines, and hovering a footnote shows its citation. Off: click a footnote number to see it.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.reading.settings.searchWikipedia', 'wikipedia'),
          ...translateSearchKeyword('fleet.reading.settings.searchPreview', 'preview')
        ]
      },
      readNext: {
        targetSectionId: 'reading-read-next',
        title: translate('fleet.reading.settings.readNext', 'Read next'),
        description: translate(
          'fleet.reading.settings.readNextDescription',
          'A wiki article ends with three related articles. The wiki the page came from is asked when you reach the end.'
        ),
        keywords: [...translateSearchKeyword('fleet.reading.settings.searchRelated', 'related')]
      },
      themes: {
        targetSectionId: 'reading-site-themes',
        title: translate('fleet.reading.settings.themes', 'Site themes'),
        description: translate(
          'fleet.reading.settings.themesDescription',
          'Hacker News, Reddit, GitHub, Lobsters, Stack Overflow and Discourse forums get an easier-to-read look on the live page, so voting, replying and signing in still work. Turn a theme on for any other site from the ⋯ menu. Aa in the address bar changes it for each site.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.reading.settings.searchTheme', 'theme'),
          ...translateSearchKeyword('fleet.reading.settings.searchFont', 'font')
        ]
      },
      sites: {
        targetSectionId: 'reading-sites',
        title: translate('fleet.reading.settings.sites', 'Remembered sites'),
        description: translate(
          'fleet.reading.settings.sitesDescription',
          'Sites that open in the reading view by themselves, keep a “Show as” pick, or have a theme choice. Nothing here leaves this computer.'
        ),
        keywords: [...translateSearchKeyword('fleet.reading.settings.searchSites', 'sites')]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getReadingSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [{ title: getReadingSettingsTitle(t) }, ...Object.values(getReadingSettingsEntriesByKey())]
}
