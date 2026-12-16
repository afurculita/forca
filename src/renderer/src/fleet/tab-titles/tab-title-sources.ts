// Forca fork: what the model is told about each sidebar tab, and the key its AI name is kept under.
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  pageAddress,
  type TabTitleSource
} from '../../../../shared/fleet/tab-titles/tab-titles-prompt'

/** A sidebar row, as the Tabs list builds it. */
export type TitleRow = {
  tabId: string
  label: string
  url: string | null
  loading: boolean
}

/**
 * The tab to name and its key, or null for a tab that keeps its own name: one the person renamed,
 * a chat, a page still loading or blank. The key changes when the tab shows something new: a page
 * by its address and title, a file by its path. A terminal keeps one name, made once it has output.
 */
export function tabTitleSource(
  tab: Pick<Tab, 'id' | 'entityId' | 'contentType'> &
    Partial<Pick<Tab, 'viewMode' | 'customLabel'>>,
  row: TitleRow,
  workspacePath: string
): { key: string; source: Omit<TabTitleSource, 'text'> } | null {
  if (tab.customLabel?.trim()) {
    return null
  }
  const title = row.label.trim()
  switch (tab.contentType) {
    case 'browser': {
      const url = row.url ?? ''
      if (row.loading || !url || url.startsWith('about:')) {
        return null
      }
      const where = pageAddress(url)
      return { key: `page|${where}|${title}`, source: { id: tab.id, kind: 'page', title, where } }
    }
    case 'editor':
    case 'diff': {
      const path = tab.entityId
      const where =
        workspacePath && path.startsWith(`${workspacePath}/`)
          ? path.slice(workspacePath.length + 1)
          : path
      return { key: `file|${path}`, source: { id: tab.id, kind: 'file', title, where } }
    }
    case 'terminal':
      return tab.viewMode === 'chat'
        ? null
        : { key: `terminal|${tab.id}`, source: { id: tab.id, kind: 'terminal', title } }
    default:
      return null
  }
}
