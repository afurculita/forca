import React, { useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Textarea } from '@/components/ui/textarea'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsSegmentedControl'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useTabChat } from '../tab-chat-store'
import { getTabChatSettingsEntriesByKey, getTabChatSettingsTitle } from './tab-chat-settings-search'

/** One risky word per line, blanks dropped. */
function riskyWords(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

/** Forca fork: the Tab chat group on the Chat UI settings page (fleet/plans/tab-chat.md, step 6). */
export function TabChatSetting({
  forceVisible = false
}: {
  forceVisible?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const enabled = useTabChat((s) => s.enabled)
  const model = useTabChat((s) => s.model)
  const layout = useTabChat((s) => s.layout)
  const englishLine = useTabChat((s) => s.englishLine)
  const risky = useTabChat((s) => s.risky)
  const [riskyDraft, setRiskyDraft] = useState(() => risky.join('\n'))
  const entries = getTabChatSettingsEntriesByKey()
  const title = getTabChatSettingsTitle(t)
  const showAll = forceVisible || matchesSettingsSearch(query, [{ title }])
  if (!showAll && !matchesSettingsSearch(query, Object.values(entries))) {
    return null
  }
  const { setPrefs } = useTabChat.getState()
  const row = (key: keyof typeof entries, child: React.ReactNode): React.JSX.Element => (
    <SearchableSetting
      {...entries[key]}
      id={entries[key].targetSectionId}
      forceVisible={showAll}
      className="max-w-none"
    >
      {child}
    </SearchableSetting>
  )
  return (
    <SettingsGroup id="tab-chat" title={title}>
      {row(
        'enabled',
        <SettingsSwitchRow
          label={entries.enabled.title}
          description={entries.enabled.description}
          checked={enabled}
          onChange={() => setPrefs({ enabled: !enabled })}
        />
      )}
      {row(
        'model',
        <SettingsRow
          label={entries.model.title}
          description={entries.model.description}
          control={
            <SettingsSegmentedControl
              size="sm"
              ariaLabel={entries.model.title}
              value={model}
              onChange={(next) => setPrefs({ model: next })}
              options={[
                { value: 'haiku', label: 'Haiku' },
                { value: 'sonnet', label: 'Sonnet' },
                { value: 'opus', label: 'Opus' }
              ]}
            />
          }
        />
      )}
      {row(
        'layout',
        <SettingsRow
          label={entries.layout.title}
          description={entries.layout.description}
          control={
            <SettingsSegmentedControl
              size="sm"
              ariaLabel={entries.layout.title}
              value={layout}
              onChange={(next) => setPrefs({ layout: next })}
              options={[
                { value: 'float', label: t('fleet.tabChat.settings.float', 'Floating') },
                { value: 'sheet', label: t('fleet.tabChat.settings.sheet', 'Docked') }
              ]}
            />
          }
        />
      )}
      {row(
        'englishLine',
        <SettingsSwitchRow
          label={entries.englishLine.title}
          description={entries.englishLine.description}
          checked={englishLine}
          onChange={() => setPrefs({ englishLine: !englishLine })}
        />
      )}
      {row(
        'risky',
        <SettingsRow
          alignTop
          label={entries.risky.title}
          description={entries.risky.description}
          control={
            <Textarea
              data-tab-chat-risky=""
              aria-label={entries.risky.title}
              rows={3}
              spellCheck={false}
              placeholder={'terraform apply\nnpm publish'}
              value={riskyDraft}
              onChange={(event) => setRiskyDraft(event.target.value)}
              onBlur={() => setPrefs({ risky: riskyWords(riskyDraft) })}
              variant="code"
              className="w-64"
            />
          }
        />
      )}
    </SettingsGroup>
  )
}
