import type {
  Tab,
  TabContentType,
  TabGroup
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatKey, ClosedOwnedTab, TabOpenedBy, WorkspaceTabOwners } from './tab-owner-model'

/** One tab a chat opened, open or closed, as its chip shows it. */
export type ChatChip = {
  tabId: string
  kind: TabContentType
  title: string
  by: TabOpenedBy
  openedAt: number
  /** Open: the tab is in the strip. Closed: only its record is left. */
  open: boolean
  /** Open beside the chat right now, as the active tab of another pane. */
  shown: boolean
  /** A closed record that can open again: a page with its URL, or a file or diff with its path. */
  reopenable: boolean
}

/** How many open chips the one-line list shows before "+N more". */
export const ONE_LINE_OPEN_CHIPS = 3

type BrowserTitles = readonly { id: string; title: string; url: string }[]

/** The title a tab shows in its strip, with a page's own title for a browser tab. */
export function liveTabTitle(tab: Tab, browserTabs: BrowserTitles | undefined): string {
  const label = tab.customLabel ?? tab.generatedLabel ?? tab.label
  if (tab.contentType !== 'browser') {
    return label
  }
  const page = browserTabs?.find((candidate) => candidate.id === tab.entityId)
  return page?.title || page?.url || label
}

/** Whether a closed record has what it needs to open again. */
export function canReopen(record: Pick<ClosedOwnedTab, 'kind' | 'url' | 'path'>): boolean {
  if (record.kind === 'browser') {
    return Boolean(record.url)
  }
  return (record.kind === 'editor' || record.kind === 'diff') && Boolean(record.path)
}

/**
 * Every tab a chat opened, oldest first. A link whose tab is gone (for example after a restart)
 * and has no closed record is left out: there is nothing to show or open again.
 */
export function chatChips(input: {
  owners: WorkspaceTabOwners
  chat: ChatKey
  tabs: readonly Tab[]
  browserTabs: BrowserTitles | undefined
  groups: readonly Pick<TabGroup, 'id' | 'activeTabId'>[]
  chatGroupId: string | undefined
}): ChatChip[] {
  const { owners, chat, tabs, browserTabs, groups, chatGroupId } = input
  const tabById = new Map(tabs.map((tab) => [tab.id, tab]))
  const shownIds = new Set(
    groups.filter((group) => group.id !== chatGroupId).map((group) => group.activeTabId)
  )
  const chips: ChatChip[] = []
  for (const [tabId, link] of Object.entries(owners.links)) {
    const tab = tabById.get(tabId)
    if (link.chat !== chat || !tab) {
      continue
    }
    chips.push({
      tabId,
      kind: tab.contentType,
      title: liveTabTitle(tab, browserTabs),
      by: link.by,
      openedAt: link.at,
      open: true,
      shown: shownIds.has(tabId),
      reopenable: false
    })
  }
  for (const record of owners.closed) {
    if (record.chat !== chat || tabById.has(record.tabId)) {
      continue
    }
    chips.push({
      tabId: record.tabId,
      kind: record.kind,
      title: record.title || record.url || record.path || '',
      by: record.by,
      openedAt: record.openedAt ?? record.closedAt,
      open: false,
      shown: false,
      reopenable: canReopen(record)
    })
  }
  return chips.sort((a, b) => a.openedAt - b.openedAt)
}

/** The one-line list: the first open chips, and how many more the count hides. */
export function oneLineChips(chips: readonly ChatChip[]): { visible: ChatChip[]; hidden: number } {
  const visible = chips.filter((chip) => chip.open).slice(0, ONE_LINE_OPEN_CHIPS)
  return { visible, hidden: chips.length - visible.length }
}
