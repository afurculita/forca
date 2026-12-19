import { useAppStoreKey } from '@/store/use-app-store-keys'
import { PluginsSettingsSection } from './list/PluginsSettingsSection'
import { appStoreActions } from '@/store/actions'
import { useClosePageHere } from '@/fleet/forca-url/page-tab/page-tab-context'

/** The app rail's Plugins page: Settings > Plugins' content in the rail-page frame. */
export default function PluginsPage(): React.JSX.Element | null {
  const settings = useAppStoreKey('settings')
  const updateSettingsOrThrow = appStoreActions.updateSettingsOrThrow
  // Forca fork (FOR-430): in a Plugins tab, close closes the tab.
  const closePluginsPage = useClosePageHere(appStoreActions.closePluginsPage)
  if (!settings) {
    return null
  }
  return (
    <PluginsSettingsSection
      mounted
      settings={settings}
      updateSettings={updateSettingsOrThrow}
      railPage={{ onClose: closePluginsPage }}
    />
  )
}
