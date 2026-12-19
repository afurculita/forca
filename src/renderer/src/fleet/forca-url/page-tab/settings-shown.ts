// Forca fork (FOR-460): "Settings is open" means the full-window page or the Settings tab on
// screen, so code that asks (the rail's Settings button, bot connector links, mobile pairing)
// treats both alike (fleet/plans/forca-urls.md, "Pages as tabs").
import { forcaTabPageId, forcaTabPageOf } from './forca-page-tab'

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

/** The Forca page (forcaTabPageId) of the tab in front, or null when none shows one. */
export function shownPageTabIdFor(view: SettingsShownView): string | null {
  if (view.activeView !== 'terminal' || view.activeTabType !== 'browser' || !view.shownTabUrl) {
    return null
  }
  const page = forcaTabPageOf(view.shownTabUrl)
  return page ? forcaTabPageId(page) : null
}

/**
 * True when a Forca page is on screen, full window or as the tab in front (FOR-431): its rail and
 * sidebar buttons light either way.
 */
export function forcaPageShownFor(view: SettingsShownView, pageId: string): boolean {
  return view.activeView === pageId || shownPageTabIdFor(view) === pageId
}

/** True when Settings is on screen, full window or as the tab in front. */
export function settingsShownFor(view: SettingsShownView): boolean {
  return forcaPageShownFor(view, 'settings')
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

/** The Forca page of the tab in front in the workspace on screen, or null (FOR-431). */
export function shownPageTabId(state: SettingsShownState): string | null {
  return shownPageTabIdFor({
    activeView: state.activeView,
    activeTabType: state.activeTabType,
    shownTabUrl: shownTabUrl(state)
  })
}
