// Forca fork (FOR-432): the window's history of places (fleet/plans/forca-urls.md, step 11). It
// records each tab brought on screen, with its address, across workspaces, chats, terminals, files,
// web pages and Forca page tabs; titlebar back and forward step through it before upstream's
// workspace and page history.
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { collectLayoutGroupIds } from '@/runtime/web-session-tabs-sync/placement/tab-group-layout-tree'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { activateWorkspaceTabPaletteResult } from '@/lib/workspace/search/tabs/workspace-tab-palette-activation'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { parseForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-parse'
import { linkForTab } from '../copy-link/tab-link'
import { showRoomTab } from '../../chat-rooms/room-show'
import { forcaTabPageOf } from '../page-tab/forca-page-tab'
import { remountPageTab } from '../page-tab/open-page-tab'
import { setPageTabAddress } from '../page-tab/page-tab-address'
import {
  EMPTY_PLACE_HISTORY,
  stepPlaceHistory,
  samePage,
  visitPlace,
  type Place,
  type PlaceHistory
} from './place-history-model'

type PlaceState = Pick<
  AppState,
  | 'activeView'
  | 'activeWorktreeId'
  | 'groupsByWorktree'
  | 'layoutByWorktree'
  | 'unifiedTabsByWorktree'
  | 'browserTabsByWorktree'
  | 'browserPagesByWorkspace'
  | 'openFiles'
>

function findTab(state: PlaceState, worktreeId: string, tabId: string): Tab | null {
  return state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId) ?? null
}

/** The address a tab shows now: a page's own, else the link Copy Link gives. */
export function tabAddress(state: PlaceState, worktreeId: string, tab: Tab): string | null {
  if (tab.contentType === 'browser') {
    return (
      state.browserTabsByWorktree[worktreeId]?.find((page) => page.id === tab.entityId)?.url ?? null
    )
  }
  const file = state.openFiles.find((entry) => entry.id === tab.entityId)
  return linkForTab(tab, file?.filePath ?? null)
}

function placeOf(state: PlaceState, worktreeId: string, tabId: string): Place | null {
  const tab = findTab(state, worktreeId, tabId)
  return tab ? { worktreeId, tabId, url: tabAddress(state, worktreeId, tab) } : null
}

/** Tabs on screen in the workspace view: each pane's selected tab. */
function shownTabIds(state: PlaceState): Set<string> {
  const worktreeId = state.activeWorktreeId
  if (state.activeView !== 'terminal' || !worktreeId) {
    return new Set()
  }
  const panes = collectLayoutGroupIds(state.layoutByWorktree[worktreeId])
  return new Set(
    (state.groupsByWorktree[worktreeId] ?? [])
      .filter((group) => panes.size === 0 || panes.has(group.id))
      .flatMap((group) => (group.activeTabId ? [group.activeTabId] : []))
  )
}

/** A closed place opens again from its address; a terminal, a new tab or no address cannot. */
export function reopensFromAddress(url: string | null): boolean {
  const target = url ? parseForcaUrl(url) : null
  return target !== null && target.kind !== 'terminal' && target.kind !== 'newtab'
}

/** The browser page a tab shows, for putting a Forca page's address back on it. */
function pageIdOf(state: PlaceState, worktreeId: string, tab: Tab): string | null {
  const workspace = state.browserTabsByWorktree[worktreeId]?.find(
    (entry) => entry.id === tab.entityId
  )
  return workspace?.activePageId ?? state.browserPagesByWorkspace[tab.entityId]?.[0]?.id ?? null
}

/** True when the tab left the Forca page the place names, so going there puts the page back. */
function leftForcaPage(state: PlaceState, place: Place, tab: Tab): boolean {
  return (
    tab.contentType === 'browser' &&
    place.url !== null &&
    forcaTabPageOf(place.url) !== null &&
    tabAddress(state, place.worktreeId, tab) !== place.url
  )
}

/** Whether back or forward can go to a place: a tab not on screen, or a closed one with an address. */
export function canGoToPlace(state: PlaceState, place: Place): boolean {
  const tab = findTab(state, place.worktreeId, place.tabId)
  if (!tab) {
    return reopensFromAddress(place.url)
  }
  const onScreen = place.worktreeId === state.activeWorktreeId && shownTabIds(state).has(tab.id)
  return !onScreen || leftForcaPage(state, place, tab)
}

/**
 * Shows an open tab, in its workspace: a room's tab in its room (room-show.ts), else the palette's
 * path, or the browser's for web page tabs.
 */
function showPlaceTab(worktreeId: string, tab: Tab): void {
  if (showRoomTab(worktreeId, tab.id)) {
    return
  }
  const { contentType } = tab
  if (contentType !== 'browser' && contentType !== 'simulator') {
    activateWorkspaceTabPaletteResult({ ...tab, contentType, tabId: tab.id, worktreeId })
    return
  }
  if (
    useAppStore.getState().activeWorktreeId !== worktreeId &&
    !activateAndRevealWorkspace(worktreeId)
  ) {
    return
  }
  if (
    contentType === 'browser' &&
    activateBrowserWorkspaceTab({ worktreeId, workspaceId: tab.entityId })
  ) {
    return
  }
  const state = useAppStore.getState()
  state.focusGroup(worktreeId, tab.groupId)
  state.activateTab(tab.id, { worktreeId })
}

/** Shows the place: its tab when still open (at the Forca page it showed), else its address. */
export async function goToPlace(place: Place): Promise<void> {
  const state = useAppStore.getState()
  const tab = findTab(state, place.worktreeId, place.tabId)
  if (!tab) {
    if (place.url) {
      const { navigateForcaUrl } = await import('../navigate-forca-url')
      await navigateForcaUrl(place.url)
    }
    return
  }
  showPlaceTab(place.worktreeId, tab)
  const pageId = place.url ? pageIdOf(state, place.worktreeId, tab) : null
  if (pageId && place.url && leftForcaPage(state, place, tab)) {
    setPageTabAddress(pageId, place.url)
    remountPageTab(pageId)
  }
}

let history: PlaceHistory = EMPTY_PLACE_HISTORY
/** Each pane's selected tab when last looked, to tell a tab brought on screen from a pane focused. */
let lastSelected = new Map<string, string>()
let lastWorktreeId: string | null = null
/** True while back or forward shows a place, so the move is not recorded as a new visit. */
let replaying = false
/** The address of a closed place back or forward is opening again, until its tab shows. */
let reopening: string | null = null

function selectedByPane(state: PlaceState, worktreeId: string): Map<string, string> {
  return new Map(
    (state.groupsByWorktree[worktreeId] ?? []).flatMap((group) =>
      group.activeTabId ? [[group.id, group.activeTabId] as const] : []
    )
  )
}

function focusedTabId(state: AppState, worktreeId: string): string | null {
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  return (
    state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
}

/** Records the tab brought on screen, or a new address on the place on screen. */
function recordShownPlace(): void {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (state.activeView !== 'terminal' || !worktreeId) {
    return
  }
  const selected = selectedByPane(state, worktreeId)
  const previous = lastSelected
  const switched = worktreeId !== lastWorktreeId
  lastSelected = selected
  lastWorktreeId = worktreeId
  if (replaying) {
    return
  }
  const brought = switched
    ? focusedTabId(state, worktreeId)
    : ([...selected].find(([groupId, tabId]) => previous.get(groupId) !== tabId)?.[1] ?? null)
  const current = history.entries[history.at]
  // Nothing brought on screen: the current place may have a new address (a section, a link).
  const tabId = brought ?? (current?.worktreeId === worktreeId ? current.tabId : null)
  const place = tabId ? placeOf(state, worktreeId, tabId) : null
  if (place && !(brought && takeReopened(place))) {
    if (brought) {
      reopening = null
    }
    history = visitPlace(history, place)
  }
}

/** Titlebar back (-1) and forward (1) in the workspace view. False when there is no place to go. */
export function stepPlaces(direction: 1 | -1): boolean {
  const state = useAppStore.getState()
  if (state.activeView !== 'terminal') {
    return false
  }
  const step = stepPlaceHistory(history, direction, (place) => canGoToPlace(state, place))
  if (!step) {
    return false
  }
  history = step.history
  replaying = true
  void goToPlace(step.place).finally(() => {
    replaying = false
    settleAfterStep(step.place)
  })
  return true
}

/**
 * After back or forward: what is on screen is the place gone to. A closed place opened again from
 * its address takes the new tab's id, so the next step finds it.
 */
function settleAfterStep(target: Place): void {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return
  }
  lastSelected = selectedByPane(state, worktreeId)
  lastWorktreeId = worktreeId
  if (findTab(state, target.worktreeId, target.tabId)) {
    return
  }
  // The tab opened from the address may show up a moment later; it takes the place when it does.
  reopening = target.url
  const tabId = focusedTabId(state, worktreeId)
  const shownNow = tabId ? placeOf(state, worktreeId, tabId) : null
  if (shownNow) {
    takeReopened(shownNow)
  }
}

/** True when the place is the one opened again from its address; it then replaces the closed one. */
function takeReopened(place: Place): boolean {
  if (!reopening || !place.url || !samePage(place.url, reopening)) {
    return false
  }
  reopening = null
  const at = history.at
  history = { entries: history.entries.map((entry, index) => (index === at ? place : entry)), at }
  return true
}

export function canStepPlaces(state: AppState, direction: 1 | -1): boolean {
  return (
    state.activeView === 'terminal' &&
    stepPlaceHistory(history, direction, (place) => canGoToPlace(state, place)) !== null
  )
}

/** Starts recording; returns the stop. */
export function registerPlaceHistory(): () => void {
  recordShownPlace()
  return subscribeAppStoreKeys(
    ['activeView', 'activeWorktreeId', 'groupsByWorktree', 'browserTabsByWorktree'],
    recordShownPlace
  )
}
