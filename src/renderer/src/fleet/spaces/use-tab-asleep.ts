import { useAppStore } from '@/store/index'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useSpaces } from './spaces-store'

/** True while a room's page is asleep: its webview was dropped after you left its space. */
export function useTabAsleep(tab: Pick<Tab, 'contentType' | 'entityId'>): boolean {
  const asleep = useSpaces((state) => state.asleep)
  return useAppStore(
    (state) =>
      tab.contentType === 'browser' &&
      asleep.size > 0 &&
      (state.browserPagesByWorkspace[tab.entityId] ?? []).some((page) => asleep.has(page.id))
  )
}
