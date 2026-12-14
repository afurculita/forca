import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'

export const getChatRoomsSettingsTitle = (t: Translate = translate): string =>
  t('fleet.chatRooms.settings.title', 'Chats & rooms')

/** Forca fork: one search entry per row of Settings → Chat UI → Chats & rooms. */
export const getChatRoomsSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      runDefault: {
        targetSectionId: 'chat-rooms-run-default',
        title: translate('fleet.chatRooms.settings.runDefault', 'New chats start as'),
        description: translate(
          'fleet.chatRooms.settings.runDefaultDescription',
          'A room keeps the chat on the left and opens its tabs on the right.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.chatRooms.settings.searchRoom', 'room'),
          ...translateSearchKeyword('fleet.chatRooms.settings.searchDefault', 'default')
        ]
      },
      offer: {
        targetSectionId: 'chat-rooms-offer',
        title: translate('fleet.chatRooms.settings.offer', 'Offer a room at 3 tabs'),
        description: translate(
          'fleet.chatRooms.settings.offerDescription',
          'Asks once, when a chat has opened 3 tabs.'
        ),
        keywords: [...translateSearchKeyword('fleet.chatRooms.settings.searchBusy', 'busy chat')]
      },
      chipsStyle: {
        targetSectionId: 'chat-rooms-chips-style',
        title: translate('fleet.chatRooms.settings.chipsStyle', "List the chat's tabs at the end"),
        description: translate(
          'fleet.chatRooms.settings.chipsStyleDescription',
          'In a chat, the tabs it opened show under the last message.'
        ),
        keywords: [...translateSearchKeyword('fleet.chatRooms.settings.searchChips', 'chips')]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getChatRoomsSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [
    { title: getChatRoomsSettingsTitle(t) },
    ...Object.values(getChatRoomsSettingsEntriesByKey())
  ]
}
