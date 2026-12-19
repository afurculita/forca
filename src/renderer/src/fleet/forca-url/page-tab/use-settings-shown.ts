// Forca fork (FOR-460, FOR-431): the hook form of isSettingsShown, and of any Forca page.
import { useContext } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { forcaPageShownFor } from './settings-shown'
import { SettingsTabContext } from './settings-tab-context'

/** True while a Forca page (forcaTabPageId) is on screen, full window or as a tab (FOR-431). */
export function useForcaPageShown(pageId: string): boolean {
  const activeView = useAppStoreKey('activeView')
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  const activeTabType = useAppStoreKey('activeTabType')
  const activeBrowserTabId = useAppStoreKey('activeBrowserTabId')
  // Only the shown tab's address, so other tabs' changes do not redraw the caller.
  const shownTabUrl = useAppStoreKey('browserTabsByWorktree', (tabs) =>
    activeWorktreeId
      ? ((tabs[activeWorktreeId] ?? []).find((tab) => tab.id === activeBrowserTabId)?.url ?? null)
      : null
  )
  return forcaPageShownFor({ activeView, activeTabType, shownTabUrl }, pageId)
}

/** True while Settings is on screen, full window or as a tab. */
export function useSettingsShown(): boolean {
  return useForcaPageShown('settings')
}

/** True for a component drawn inside a Settings tab, shown or not. */
export function useInsideSettingsTab(): boolean {
  return useContext(SettingsTabContext) !== null
}
