import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { useSpaces } from '../../spaces/spaces-store'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { DEFAULT_PANE_WIDTH, type SpaceRecordsSaved } from '../../spaces/space-records'
import { shownSpace, spaceOfWorktree } from '../../spaces/space-data'
import { ensureHomeFolder, homeWorktreeId } from '../../spaces/space-home'
import { ensurePersonalSpace } from '../../spaces/personal-space'
import type { SpaceId } from '../../spaces/spaces-model'
import { useSpacePane } from './space-pane-store'
import type { SpaceTabRef } from './space-tab-pins'

/**
 * The side pane on screen: a workspace of the space beside the workspace in use. `homeId` is the
 * space folder's workspace; `worktreeId` is the one shown, the folder's or a pinned tab's; a
 * pinned tab shows only its own pane group (`groupId`).
 */
export type SpaceSidePane = {
  space: SpaceId
  homeId: string | null
  worktreeId: string
  groupId: string | null
  width: number
  full: boolean
}

type PaneFlags = Pick<ReturnType<typeof useSpacePane.getState>, 'open' | 'full'> &
  Partial<Pick<ReturnType<typeof useSpacePane.getState>, 'shown'>>

/** The tab's own pane group, when the tab still exists in that workspace. */
function groupOfTab(state: AppState, tab: SpaceTabRef): string | null {
  return (
    state.unifiedTabsByWorktree[tab.worktreeId]?.find((entry) => entry.id === tab.tabId)?.groupId ??
    null
  )
}

/**
 * The pane shows when spaces mode is on, the workspace in use is in a space, and the space's pane
 * is open. It shows the pinned tab picked last, unless that tab is in the workspace in use; else
 * the space folder's workspace, unless you are in it.
 */
export function spaceSidePane(
  state: AppState,
  pane: PaneFlags = useSpacePane.getState(),
  records: Pick<SpaceRecordsSaved, 'records' | 'paneWidth'> = useSpaceRecords.getState()
): SpaceSidePane | null {
  if (!useSpaces.getState().on) {
    return null
  }
  const active = state.activeWorktreeId
  const space = spaceOfWorktree(state, active)
  if (!space || !pane.open[space]) {
    return null
  }
  const homeId = homeWorktreeId(state, space, records.records)
  const shown = pane.shown?.[space] ?? null
  const pinnedGroup =
    shown && shown.worktreeId !== active && spaceOfWorktree(state, shown.worktreeId) === space
      ? groupOfTab(state, shown)
      : null
  const worktreeId = pinnedGroup && shown ? shown.worktreeId : homeId
  if (!worktreeId || worktreeId === active) {
    return null
  }
  return {
    space,
    homeId,
    worktreeId,
    groupId: pinnedGroup,
    width: records.paneWidth[space] ?? DEFAULT_PANE_WIDTH,
    full: Boolean(pane.full[space])
  }
}

/** True for the workspace shown in the side pane: its browser keys answer only events aimed at it. */
export function isSpaceSidePaneWorktree(worktreeId: string): boolean {
  return spaceSidePane(useAppStore.getState())?.worktreeId === worktreeId
}

/**
 * Shows a space tab of any kind. In the workspace in use it is just activated there. Else, while
 * you are in the space, it shows in the side pane; outside the space, its workspace opens.
 */
export function showSpaceTabRef(space: SpaceId, tab: SpaceTabRef, pinned: boolean): void {
  const state = useAppStore.getState()
  if (tab.worktreeId !== state.activeWorktreeId) {
    const inSpace = spaceOfWorktree(state, state.activeWorktreeId) === space
    if (inSpace && useSpaces.getState().on) {
      useSpacePane.getState().setShown(space, pinned ? tab : null)
      useSpacePane.getState().setOpen(space, true)
    } else {
      activateAndRevealWorkspace(tab.worktreeId)
    }
  }
  state.activateTab(tab.tabId, { worktreeId: tab.worktreeId })
}

/** Shows a page of the space folder: in its own workspace when you are there, else in the side pane. */
export function showSpaceTab(space: SpaceId, homeId: string, browserTabId: string): void {
  const state = useAppStore.getState()
  const inSpace = spaceOfWorktree(state, state.activeWorktreeId) === space
  if (inSpace && state.activeWorktreeId !== homeId && useSpaces.getState().on) {
    useSpacePane.getState().setShown(space, null)
    useSpacePane.getState().setOpen(space, true)
  } else if (state.activeWorktreeId !== homeId) {
    activateAndRevealWorkspace(homeId)
  }
  activateBrowserWorkspaceTab({ worktreeId: homeId, workspaceId: browserTabId })
}

/** Opens a page as a tab of the space's folder workspace and shows it. */
export async function openInSpace(
  space: SpaceId,
  url: string,
  options: { focusAddressBar?: boolean } = {}
): Promise<boolean> {
  const homeId = await ensureHomeFolder(space)
  if (!homeId) {
    return false
  }
  const tab = useAppStore.getState().createBrowserTab(homeId, url, {
    title: options.focusAddressBar
      ? translate('auto.components.Terminal.37da0d736f', 'New Browser Tab')
      : undefined,
    focusAddressBar: options.focusAddressBar,
    browserRuntimeEnvironmentId: null
  })
  if (tab) {
    showSpaceTab(space, homeId, tab.id)
  }
  return Boolean(tab)
}

/** The space a tab you open yourself belongs to: the one on screen. */
function currentSpace(): SpaceId | null {
  const state = useAppStore.getState()
  return useSpaces.getState().on ? shownSpace(state, useSpaces.getState().current) : null
}

/**
 * Seam for ⌘⇧B and the "+" menu: in spaces mode a browser tab you open yourself is a space tab.
 * True when it opened one; false leaves upstream's own new tab (spaces off, or a space with no
 * folder yet, or you are in the space folder already).
 */
export function openNewTabAsSpaceTab(): boolean {
  const space = currentSpace()
  const state = useAppStore.getState()
  if (!space) {
    return false
  }
  const homeId = homeWorktreeId(state, space)
  if (!homeId || homeId === state.activeWorktreeId) {
    return false
  }
  void openInSpace(space, state.browserDefaultUrl ?? 'about:blank', { focusAddressBar: true })
  return true
}

/** A link from another app: a tab in the space on screen, or the Personal space when spaces are off. */
export async function openOutsideLink(url: string): Promise<void> {
  const space = currentSpace() ?? (await ensurePersonalSpace())
  if (!space || !(await openInSpace(space, url))) {
    toast.error('Could not open the link', { description: url })
  }
}
