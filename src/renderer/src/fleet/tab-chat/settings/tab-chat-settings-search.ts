import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'

export const getTabChatSettingsTitle = (t: Translate = translate): string =>
  t('fleet.tabChat.settings.title', 'Tab chat')

/** Forca fork: one search entry per row of Settings → Chat UI → Tab chat. */
export const getTabChatSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      enabled: {
        targetSectionId: 'tab-chat-enabled',
        title: translate('fleet.tabChat.settings.enabled', 'Floating chat over tabs'),
        description: translate(
          'fleet.tabChat.settings.enabledDescription',
          'Ask about a page, terminal, file or diff with ✦ Ask or ⌥Space.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.tabChat.settings.searchAsk', 'ask'),
          ...translateSearchKeyword('fleet.tabChat.settings.searchFloating', 'floating')
        ]
      },
      model: {
        targetSectionId: 'tab-chat-model',
        title: translate('fleet.tabChat.settings.model', 'Quick answers use'),
        description: translate(
          'fleet.tabChat.settings.modelDescription',
          'Quick answers use its model and effort. Let it act and Hand to agent start this agent with Fast and Ultracode too.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.tabChat.settings.searchModel', 'model'),
          ...translateSearchKeyword('fleet.tabChat.settings.searchAgent', 'agent')
        ]
      },
      layout: {
        targetSectionId: 'tab-chat-layout',
        title: translate('fleet.tabChat.settings.layout', 'The chat opens'),
        description: translate(
          'fleet.tabChat.settings.layoutDescription',
          'Floating over the tab, or docked along its right edge.'
        ),
        keywords: [...translateSearchKeyword('fleet.tabChat.settings.searchDock', 'dock')]
      },
      englishLine: {
        targetSectionId: 'tab-chat-english-line',
        title: translate('fleet.tabChat.settings.englishLine', 'English in terminals'),
        description: translate(
          'fleet.tabChat.settings.englishLineDescription',
          'Type a request in plain English and press Enter to get a command.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.tabChat.settings.searchTerminal', 'terminal'),
          ...translateSearchKeyword('fleet.tabChat.settings.searchCommand', 'command')
        ]
      },
      risky: {
        targetSectionId: 'tab-chat-risky',
        title: translate('fleet.tabChat.settings.risky', 'Also ask twice before'),
        description: translate(
          'fleet.tabChat.settings.riskyDescription',
          'One per line. A command that holds one of these needs Enter twice, like rm -rf or git push --force.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.tabChat.settings.searchRisky', 'risky'),
          ...translateSearchKeyword('fleet.tabChat.settings.searchDanger', 'dangerous')
        ]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getTabChatSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [{ title: getTabChatSettingsTitle(t) }, ...Object.values(getTabChatSettingsEntriesByKey())]
}
