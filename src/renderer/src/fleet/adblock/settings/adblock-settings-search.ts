import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'

export const getAdblockSettingsTitle = (t: Translate = translate): string =>
  t('fleet.adblock.settings.title', 'Ad blocking')

/** Forca fork: one search entry per row of Settings › Browser › Ad blocking. */
export const getAdblockSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      level: {
        targetSectionId: 'adblock',
        title: translate('fleet.adblock.settings.level', 'Block ads and trackers'),
        description: translate(
          'fleet.adblock.settings.levelDescription',
          'Uses Brave’s blocker and Brave’s lists. Standard keeps sites working; Aggressive also blocks a site’s own ads and may break a few pages.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.adblock.settings.searchAds', 'ads'),
          ...translateSearchKeyword('fleet.adblock.settings.searchTrackers', 'trackers'),
          ...translateSearchKeyword('fleet.adblock.settings.searchBlocker', 'adblock'),
          ...translateSearchKeyword('fleet.adblock.settings.searchShields', 'shields')
        ]
      },
      cookies: {
        targetSectionId: 'adblock-cookies',
        title: translate('fleet.adblock.settings.cookies', 'Hide cookie notices'),
        description: translate(
          'fleet.adblock.settings.cookiesDescription',
          'Hides “We use cookies” banners. Nothing is accepted for you.'
        ),
        keywords: [...translateSearchKeyword('fleet.adblock.settings.searchCookies', 'cookie')]
      },
      links: {
        targetSectionId: 'adblock-links',
        title: translate('fleet.adblock.settings.links', 'Remove tracking from links'),
        description: translate(
          'fleet.adblock.settings.linksDescription',
          'Removes tracking parts like utm_source and fbclid from pages you open and links you copy. Uses AdGuard’s list from Brave’s catalog.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.adblock.settings.searchUtm', 'utm'),
          ...translateSearchKeyword('fleet.adblock.settings.searchCopyLink', 'copy link')
        ]
      },
      lists: {
        targetSectionId: 'adblock-lists',
        title: translate('fleet.adblock.settings.lists', 'Filter lists'),
        description: translate(
          'fleet.adblock.settings.listsDescription',
          'Brave’s lists. They update once a day.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.adblock.settings.searchEasylist', 'easylist'),
          ...translateSearchKeyword('fleet.adblock.settings.searchAnnoyances', 'annoyances')
        ]
      },
      custom: {
        targetSectionId: 'adblock-custom',
        title: translate('fleet.adblock.settings.custom', 'Your lists and filters'),
        description: translate(
          'fleet.adblock.settings.customDescription',
          'Add a list by its address, or write your own rules, one per line, as filter lists write them.'
        ),
        keywords: [...translateSearchKeyword('fleet.adblock.settings.searchFilters', 'filters')]
      },
      hidden: {
        targetSectionId: 'adblock-hidden',
        title: translate('fleet.adblock.settings.hidden', 'Hidden elements'),
        description: translate(
          'fleet.adblock.settings.hiddenDescription',
          'Parts of pages you hid with Block an element (the shield, or ⌘K).'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.adblock.settings.searchHide', 'hide'),
          ...translateSearchKeyword('fleet.adblock.settings.searchElement', 'element')
        ]
      },
      sites: {
        targetSectionId: 'adblock-sites',
        title: translate('fleet.adblock.settings.sites', 'Sites without blocking'),
        description: translate(
          'fleet.adblock.settings.sitesDescription',
          'Turned off from the shield in the address bar. A site covers its subdomains.'
        ),
        keywords: [...translateSearchKeyword('fleet.adblock.settings.searchSites', 'allow')]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getAdblockSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [{ title: getAdblockSettingsTitle(t) }, ...Object.values(getAdblockSettingsEntriesByKey())]
}
