import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SettingsSwitchRow } from '@/components/settings/form-controls/SettingsFormControls'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useForcaLook } from './forca-look-store'

/** Forca fork: the switch for the Huecode look, at the top of Appearance. */
export function ForcaLookSetting({
  searchQuery
}: {
  searchQuery: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const look = useForcaLook((state) => state.look)
  const title = t('fleet.look.huecode', 'Huecode colours')
  const description = t(
    'fleet.look.huecodeDescription',
    'Warm cream and dark backgrounds, a four-colour ring while agents work, glossy space chips and a tab highlight that slides.'
  )
  const entry = { title, description }
  if (!matchesSettingsSearch(searchQuery, entry)) {
    return null
  }
  return (
    <SettingsGroup title={t('fleet.look.group', 'Forca look')}>
      <SettingsSwitchRow
        label={title}
        description={description}
        checked={look === 'huecode'}
        onChange={(checked) => useForcaLook.getState().setLook(checked ? 'huecode' : 'classic')}
      />
    </SettingsGroup>
  )
}
