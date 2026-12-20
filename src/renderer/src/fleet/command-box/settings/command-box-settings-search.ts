import { Search } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'

/** Forca fork (fleet/plans/command-box.md, step 1): Settings › Command box. */

export const COMMAND_BOX_SETTINGS_SECTION_ID = 'command-box'

export const getCommandBoxSettingsTitle = (t: Translate = translate): string =>
  t('fleet.commandBox.settings.title', 'Command box')

export const getCommandBoxSettingsDescription = (t: Translate = translate): string =>
  t(
    'fleet.commandBox.settings.description',
    'The ⌘T box in the sidebar: / commands, @ mentions, # tasks, ! run, = calc, and web keywords.'
  )

export const getCommandBoxSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      shortcuts: {
        targetSectionId: 'command-box-shortcuts',
        title: translate('fleet.commandBox.settings.shortcuts', 'Search shortcuts'),
        description: translate(
          'fleet.commandBox.settings.shortcutsDescription',
          'Type a keyword and a space to search a site, like "gh react". A shortcut can belong to one space; there it wins over one with the same keyword.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.commandBox.settings.searchKeyword', 'keyword'),
          ...translateSearchKeyword('fleet.commandBox.settings.searchEngine', 'search engine'),
          ...translateSearchKeyword('fleet.commandBox.settings.searchPalette', 'palette')
        ]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getCommandBoxSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [
    { title: getCommandBoxSettingsTitle(t) },
    ...Object.values(getCommandBoxSettingsEntriesByKey())
  ]
}

/** The Settings nav row for the Command box page. */
export function buildFleetCommandBoxSettingsSection(t: Translate = translate): SettingsNavSection {
  return {
    id: COMMAND_BOX_SETTINGS_SECTION_ID,
    title: getCommandBoxSettingsTitle(t),
    description: getCommandBoxSettingsDescription(t),
    icon: Search,
    searchEntries: getCommandBoxSettingsSearchEntries(t),
    group: 'interface'
  }
}
