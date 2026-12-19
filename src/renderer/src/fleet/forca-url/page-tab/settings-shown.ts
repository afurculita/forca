// Forca fork (FOR-460): "Settings is open" means the full-window page or the Settings tab on
// screen, so code that asks (the rail's Settings button, bot connector links, mobile pairing)
// treats both alike (fleet/plans/forca-urls.md, "Pages as tabs").
import { forcaTabPageOf } from './forca-page-tab'

/** The app state the check reads; the store's state fits it. */
export type SettingsShownState = {
  activeView: string
  activeWorktreeId: string | null
  activeTabType: string | null
  activeBrowserTabId: string | null
  browserTabsByWorktree: Readonly<Record<string, readonly { id: string; url: string }[]>>
}

/** What decides it: the view, the kind of tab in front, and that tab's address. */
export type SettingsShownView = {
  activeView: string
  activeTabType: string | null
  shownTabUrl: string | null
}

/** True when Settings is on screen, full window or as the tab in front. */
export function settingsShownFor(view: SettingsShownView): boolean {
  if (view.activeView === 'settings') {
    return true
  }
  return (
    view.activeView === 'terminal' &&
    view.activeTabType === 'browser' &&
    view.shownTabUrl !== null &&
    forcaTabPageOf(view.shownTabUrl)?.kind === 'settings'
  )
}

/** The address of the browser tab in front in the workspace on screen. */
function shownTabUrl(state: SettingsShownState): string | null {
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return null
  }
  const tab = (state.browserTabsByWorktree[worktreeId] ?? []).find(
    (entry) => entry.id === state.activeBrowserTabId
  )
  return tab?.url ?? null
}

/** True when the workspace on screen shows its Settings tab. */
export function settingsTabShown(state: SettingsShownState): boolean {
  return state.activeView !== 'settings' && isSettingsShown(state)
}

/** True when Settings is on screen, full window or as a tab. */
export function isSettingsShown(state: SettingsShownState): boolean {
  return settingsShownFor({
    activeView: state.activeView,
    activeTabType: state.activeTabType,
    shownTabUrl: shownTabUrl(state)
  })
}
