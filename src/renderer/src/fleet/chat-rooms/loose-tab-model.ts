import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TabOwnerLink } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'

/**
 * A tab no open chat owns and no room shares: it lists under Pages, outside every room. When the
 * person picks one sitting in a room's right pane, it shows there alone (room-loose-view.ts).
 */
export function isLooseTab(input: {
  tabId: string
  tabs: readonly Pick<Tab, 'id' | 'entityId' | 'contentType'>[]
  links: Readonly<Record<string, TabOwnerLink>>
  shared: Readonly<Record<string, unknown>>
}): boolean {
  const { tabId, tabs, links, shared } = input
  const tab = tabs.find((entry) => entry.id === tabId)
  if (!tab || chatKeyForTab(tab) !== null || Object.hasOwn(shared, tabId)) {
    return false
  }
  const owner = links[tabId]?.chat
  return owner === undefined || !tabs.some((entry) => chatKeyForTab(entry) === owner)
}
