// Forca fork (FOR-425): the link of what is on screen, for ⌘J "Copy Link to This": the Focus page,
// a full page (Settings, Tasks, Memory, Links, …), or the active tab of the workspace on screen
// (a chat, terminal or file's forca:// / file:// link, a web page's address), else the workspace.
import type { AppState } from '@/store/types'
import { useFocus } from '@/fleet/focus/focus-store'
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import {
  FORCA_SIMPLE_PAGES,
  type ForcaSimplePage
} from '../../../../../shared/fleet/forca-url/forca-url-types'
import { linkForTab, workspaceLink } from './tab-link'
import { settingsSectionLink } from './settings-link'
import { isForcaSchemeUrl } from '../../../../../shared/fleet/forca-url/forca-url-parse'
import { openTaskLink } from './task-link'

type PlaceState = Pick<
  AppState,
  | 'activeView'
  | 'activeWorktreeId'
  | 'activeGroupIdByWorktree'
  | 'groupsByWorktree'
  | 'unifiedTabsByWorktree'
  | 'browserTabsByWorktree'
  | 'openFiles'
  | 'settingsNavigationTarget'
>

function isSimplePage(view: string): view is ForcaSimplePage {
  return FORCA_SIMPLE_PAGES.some((page) => page === view)
}

function activeTabLink(state: PlaceState, worktreeId: string): string | null {
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  const group = state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === groupId)
  const tab = state.unifiedTabsByWorktree[worktreeId]?.find(
    (entry) => entry.id === group?.activeTabId
  )
  if (!tab) {
    return null
  }
  if (tab.contentType === 'browser') {
    const page = state.browserTabsByWorktree[worktreeId]?.find((entry) => entry.id === tab.entityId)
    // A Forca page tab's address, the new tab page's included, is its link too (FOR-430, FOR-431).
    return page && (page.url.startsWith('http') || isForcaSchemeUrl(page.url)) ? page.url : null
  }
  const file = state.openFiles.find((entry) => entry.id === tab.entityId)
  return linkForTab(tab, file?.filePath ?? null)
}

export function currentPlaceLink(state: PlaceState): string | null {
  const focusTab = useFocus.getState().pageTab
  if (focusTab) {
    return formatForcaUrl({ kind: 'focus', tab: focusTab })
  }
  const view = state.activeView
  if (view === 'settings') {
    const pane = state.settingsNavigationTarget?.pane
    return (
      (pane ? settingsSectionLink(pane) : null) ??
      formatForcaUrl({
        kind: 'settings',
        page: null,
        section: null
      })
    )
  }
  if (view === 'tasks') {
    return openTaskLink() ?? formatForcaUrl({ kind: 'tasks' })
  }
  if (view === 'memory') {
    return formatForcaUrl({ kind: 'memory', project: null, tab: 'memory' })
  }
  if (isSimplePage(view)) {
    return formatForcaUrl({ kind: 'page', page: view })
  }
  const worktreeId = state.activeWorktreeId
  if (view !== 'terminal' || !worktreeId) {
    return null
  }
  return activeTabLink(state, worktreeId) ?? workspaceLink(worktreeId)
}
