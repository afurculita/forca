import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import { translateSearchKeyword } from '@/fleet/settings-search/translate-search-keyword'

const keywords = () => [
  ...translateSearchKeyword('settings.memory.keywordMemory', 'memory'),
  ...translateSearchKeyword('settings.memory.keywordRemember', 'remember'),
  ...translateSearchKeyword('settings.memory.keywordInbox', 'inbox'),
  ...translateSearchKeyword('settings.memory.keywordUndo', 'undo')
]

export const getMemorySettingsSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate('settings.memory.searchTitle', 'Shared agent memory'),
    description: translate(
      'settings.memory.searchDescription',
      'What every agent knows about you and each project, its inbox and its history.'
    ),
    keywords: keywords()
  }
])
