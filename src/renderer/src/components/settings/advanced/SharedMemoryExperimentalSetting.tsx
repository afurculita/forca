import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { Label } from '../../ui/label'
import { Switch } from '../../ui/switch'
import { useAppStoreKey } from '../../../store/use-app-store-keys'
import { matchesSettingsSearch } from '../search/settings-search'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { getExperimentalSearchEntry } from './experimental-search'
import { useTranslate } from '@/i18n/use-translate'

type Props = {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
}

export function SharedMemoryExperimentalSetting({
  settings,
  updateSettings
}: Props): React.JSX.Element | null {
  const t = useTranslate()
  const searchQuery = useAppStoreKey('settingsSearchQuery')
  const entry = getExperimentalSearchEntry().sharedMemory
  if (!matchesSettingsSearch(searchQuery, [entry])) {
    return null
  }
  const enabled = settings.experimentalSharedMemory === true
  return (
    <SearchableSetting
      title={entry.title}
      description={entry.description}
      keywords={entry.keywords}
      className="space-y-3 py-3"
      id="experimental-shared-memory"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 shrink space-y-1.5">
          <Label>{entry.title}</Label>
          <p className="text-xs text-muted-foreground">
            {t(
              'settings.experimental.sharedMemory.details',
              'New chats with any agent read one memory kept in ~/.orca/memory, and save to it with orca memory. Claude chats stop using their own auto-memory. Run orca memory import claude first to bring it along.'
            )}
          </p>
        </div>
        <Switch
          aria-label={entry.title}
          checked={enabled}
          onCheckedChange={(checked) => {
            void updateSettings({ experimentalSharedMemory: checked })
          }}
        />
      </div>
    </SearchableSetting>
  )
}
