// Forca fork (FOR-429): what Settings needs to know when it is shown in a tab. Outside a tab the
// hooks do nothing and Settings works as before.
import { createContext, useCallback, useContext, useEffect } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { settingsSectionLink } from '../copy-link/settings-link'
import { closeSettingsTab, FORCA_SETTINGS_URL, showSettingsAddress } from './settings-tab'

/** The browser page id of the tab Settings is shown in; null in the full-window page. */
export const SettingsTabContext = createContext<string | null>(null)

/** The tab's address follows the section in view, once Settings has reached any section asked for. */
export function useSettingsTabAddress(sectionId: string): void {
  const pageId = useContext(SettingsTabContext)
  const moving = useAppStoreKey('settingsNavigationTarget', (target) => target !== null)
  useEffect(() => {
    // Why the store read: the hook's value is from render, and a target may have been asked for
    // since (the tab's own address, applied by the effect before this one).
    if (!pageId || moving || useAppStore.getState().settingsNavigationTarget !== null) {
      return
    }
    showSettingsAddress(pageId, settingsSectionLink(sectionId) ?? FORCA_SETTINGS_URL)
  }, [moving, pageId, sectionId])
}

/** In a tab, Settings' back and close buttons close the tab instead of the full-window page. */
export function useCloseSettings(closeSettingsPage: () => void): () => void {
  const pageId = useContext(SettingsTabContext)
  return useCallback(() => {
    if (pageId) {
      closeSettingsTab(pageId)
    } else {
      closeSettingsPage()
    }
  }, [closeSettingsPage, pageId])
}
