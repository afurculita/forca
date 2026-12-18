import { Route } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'

/** Forca fork (fleet/plans/link-routing.md): Settings › Links. */

export const LINKS_SETTINGS_SECTION_ID = 'links'

export const getLinksSettingsTitle = (t: Translate = translate): string =>
  t('fleet.linkRouting.settings.title', 'Links')

export const getLinksSettingsDescription = (t: Translate = translate): string =>
  t(
    'fleet.linkRouting.settings.description',
    'Where links from other apps open: the space they belong to, found from your rules and what Forca knows.'
  )

export const getLinksSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      page: {
        targetSectionId: 'links-page',
        title: translate('fleet.linkRouting.settings.page', 'Rules and recent links'),
        description: translate(
          'fleet.linkRouting.settings.pageDescription',
          'Your rules by space, links that need you, and a box to try a link, on the Links page.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.linkRouting.settings.searchRules', 'rules'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchArc', 'arc'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchAtc', 'air traffic control'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchRouting', 'routing'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchTest', 'test')
        ]
      },
      fallback: {
        targetSectionId: 'links-fallback',
        title: translate('fleet.linkRouting.settings.fallback', 'When Forca is not sure'),
        description: translate(
          'fleet.linkRouting.settings.fallbackDescription',
          'Where a link goes when no rule or clue places it.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.linkRouting.settings.searchBrowser', 'browser'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchLinkWindow', 'link window'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchUnsorted', 'unsorted')
        ]
      },
      landing: {
        targetSectionId: 'links-landing',
        title: translate('fleet.linkRouting.settings.landing', 'Land quietly'),
        description: translate(
          'fleet.linkRouting.settings.landingDescription',
          'A link that belongs in another space opens there without switching your screen. Its dock square shows a count; click it to go there.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.linkRouting.settings.searchQuiet', 'quiet'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchBackground', 'background'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchDock', 'dock')
        ]
      },
      smart: {
        targetSectionId: 'links-smart',
        title: translate('fleet.linkRouting.settings.smartUses', 'What Forca uses'),
        description: translate(
          'fleet.linkRouting.settings.smartUsesDescription',
          'Clues Forca uses with no setup. Your own rules come first.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.linkRouting.settings.searchGithub', 'github'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchLocalhost', 'localhost'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchSlack', 'slack'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchSender', 'sender app'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchTracking', 'tracking'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchShortLink', 'short link'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchProfile', 'profile'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchCalendar', 'calendar'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchSignIn', 'sign in'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchTask', 'task'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchPreview', 'preview deploy')
        ]
      },
      haiku: {
        targetSectionId: 'links-haiku',
        title: translate('fleet.linkRouting.smart.haiku', 'Ask Haiku about unsure links'),
        description: translate(
          'fleet.linkRouting.smart.haikuDescription',
          "Sends the link's address, its page title and your space names to Claude Haiku, with your Claude sign-in. If it names a space, Forca offers to move the link there."
        ),
        keywords: [...translateSearchKeyword('fleet.linkRouting.settings.searchHaiku', 'haiku')]
      },
      apps: {
        targetSectionId: 'links-apps',
        title: translate('fleet.linkRouting.settings.apps', 'Open in their apps'),
        description: translate(
          'fleet.linkRouting.settings.appsDescription',
          'Meeting, design and chat links skip the browser. Each chip can open the page here instead.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.linkRouting.settings.searchZoom', 'zoom'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchMeet', 'google meet'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchFigma', 'figma'),
          ...translateSearchKeyword('fleet.linkRouting.settings.searchMeeting', 'meeting')
        ]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getLinksSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [{ title: getLinksSettingsTitle(t) }, ...Object.values(getLinksSettingsEntriesByKey())]
}

/** The Settings nav row for the Links page. */
export function buildFleetLinksSettingsSection(t: Translate = translate): SettingsNavSection {
  return {
    id: LINKS_SETTINGS_SECTION_ID,
    title: getLinksSettingsTitle(t),
    description: getLinksSettingsDescription(t),
    icon: Route,
    searchEntries: getLinksSettingsSearchEntries(t),
    group: 'interface'
  }
}
