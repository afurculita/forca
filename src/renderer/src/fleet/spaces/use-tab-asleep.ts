import { useAppStoreEntry } from '@/store/use-app-store-keys'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useSpaces } from './spaces-store'

/** True while a room's page is asleep: its webview was dropped after you left its space. */
export function useTabAsleep(tab: Pick<Tab, 'contentType' | 'entityId'>): boolean {
  const asleep = useSpaces((state) => state.asleep)
  const browser = tab.contentType === 'browser'
  return useAppStoreEntry(
    'browserPagesByWorkspace',
    browser ? tab.entityId : null,
    (pages) => browser && asleep.size > 0 && (pages ?? []).some((page) => asleep.has(page.id))
  )
}
