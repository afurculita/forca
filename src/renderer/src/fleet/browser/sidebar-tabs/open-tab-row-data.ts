import type { AppState } from '@/store/types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { liveTabTitle } from '../../chat-rooms/chat-chips-model'
import { tabLastSeen } from './left-open'

export type WorkspaceOpenTabRowData = {
  tabId: string
  label: string
  kind: PaneTabKind
  /** The page's id, for browser tabs. */
  pageId: string | null
  favicon: string | null
  loading: boolean
  shown: boolean
  lastSeen: number
  url: string | null
  /** A file tab's path, for its type icon. */
  filePath: string | null
  openedAt: number
}

type RowState = Pick<AppState, 'tabsByWorktree' | 'browserTabsByWorktree' | 'openFiles'>

/** What the tab strip shows: a terminal's live title, else the tab's own label. */
export function terminalOrTabTitle(
  state: Pick<AppState, 'tabsByWorktree'>,
  worktreeId: string,
  tab: Pick<Tab, 'contentType' | 'entityId' | 'customLabel' | 'label'>
): string {
  const terminal =
    tab.contentType === 'terminal'
      ? state.tabsByWorktree[worktreeId]?.find((entry) => entry.id === tab.entityId)
      : undefined
  return tab.customLabel || terminal?.customTitle || terminal?.title || tab.label || 'Tab'
}

/** A Tabs row's data: its name, icon, page and when it was opened and last looked at. */
export function openTabRowData(
  state: RowState,
  worktreeId: string,
  tab: Tab,
  shown: boolean
): WorkspaceOpenTabRowData {
  const pages = state.browserTabsByWorktree[worktreeId]
  const page =
    tab.contentType === 'browser'
      ? pages?.find((candidate) => candidate.id === tab.entityId)
      : undefined
  return {
    tabId: tab.id,
    label: page ? liveTabTitle(tab, pages) : terminalOrTabTitle(state, worktreeId, tab),
    kind: paneTabKindOf(tab.contentType, tab.viewMode),
    pageId: page?.id ?? null,
    favicon: page?.faviconUrl ?? null,
    loading: page?.loading ?? false,
    shown,
    lastSeen: tabLastSeen(tab),
    url: page?.url ?? null,
    filePath:
      tab.contentType === 'editor' || tab.contentType === 'diff'
        ? (state.openFiles.find((file) => file.id === tab.entityId)?.filePath ?? null)
        : null,
    openedAt: tab.createdAt
  }
}
