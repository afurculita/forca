import React from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsSegmentedControl'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useChatRoomStart, useChatRunDefault } from '../chat-room-start-store'
import { useChatChipsStyle } from '../chat-chips-style-store'
import {
  getChatRoomsSettingsEntriesByKey,
  getChatRoomsSettingsTitle
} from './chat-rooms-settings-search'

/** Forca fork: the Chats & rooms group on the Chat UI settings page. */
export function ChatRoomsSetting({
  forceVisible = false
}: {
  forceVisible?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const runDefault = useChatRunDefault()
  const offerOff = useChatRoomStart((state) => state.offer.off)
  const chipsStyle = useChatChipsStyle((state) => state.style)
  const entries = getChatRoomsSettingsEntriesByKey()
  const title = getChatRoomsSettingsTitle(t)
  const showAll = forceVisible || matchesSettingsSearch(query, [{ title }])
  if (!showAll && !matchesSettingsSearch(query, Object.values(entries))) {
    return null
  }
  return (
    <SettingsGroup id="chat-rooms" title={title}>
      <SearchableSetting
        {...entries.runDefault}
        id={entries.runDefault.targetSectionId}
        forceVisible={showAll}
        className="max-w-none"
      >
        <SettingsRow
          label={entries.runDefault.title}
          description={entries.runDefault.description}
          control={
            <SettingsSegmentedControl
              size="sm"
              ariaLabel={entries.runDefault.title}
              value={runDefault}
              onChange={(mode) => useChatRoomStart.getState().pickRunDefault(mode)}
              options={[
                { value: 'chat', label: t('fleet.chatRooms.settings.chat', 'Chat') },
                { value: 'room', label: t('fleet.chatRooms.settings.room', 'Room') }
              ]}
            />
          }
        />
      </SearchableSetting>
      <SearchableSetting
        {...entries.offer}
        id={entries.offer.targetSectionId}
        forceVisible={showAll}
        className="max-w-none"
      >
        <SettingsSwitchRow
          label={entries.offer.title}
          description={entries.offer.description}
          checked={!offerOff}
          onChange={() => useChatRoomStart.getState().setOfferOff(!offerOff)}
        />
      </SearchableSetting>
      <SearchableSetting
        {...entries.chipsStyle}
        id={entries.chipsStyle.targetSectionId}
        forceVisible={showAll}
        className="max-w-none"
      >
        <SettingsRow
          label={entries.chipsStyle.title}
          description={entries.chipsStyle.description}
          control={
            <SettingsSegmentedControl
              size="sm"
              ariaLabel={entries.chipsStyle.title}
              value={chipsStyle}
              onChange={(style) => useChatChipsStyle.getState().setStyle(style)}
              options={[
                { value: 'line', label: t('fleet.chatRooms.settings.oneLine', 'One line') },
                { value: 'full', label: t('fleet.chatRooms.settings.fullList', 'Full list') }
              ]}
            />
          }
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
