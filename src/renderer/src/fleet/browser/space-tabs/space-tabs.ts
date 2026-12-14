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

/** The side pane on screen: the space folder's workspace beside the workspace in use. */
export type SpaceSidePane = { space: SpaceId; homeId: string; width: number; full: boolean }

/**
 * The pane shows when spaces mode is on, the workspace in use is in a space with a folder, is not
 * that folder's own workspace, and the space's pane is open.
 */
export function spaceSidePane(
  state: AppState,
  pane: Pick<ReturnType<typeof useSpacePane.getState>, 'open' | 'full'> = useSpacePane.getState(),
  records: Pick<SpaceRecordsSaved, 'records' | 'paneWidth'> = useSpaceRecords.getState()
): SpaceSidePane | null {
  if (!useSpaces.getState().on) {
    return null
  }
  const space = spaceOfWorktree(state, state.activeWorktreeId)
  if (!space || !pane.open[space]) {
    return null
  }
  const homeId = homeWorktreeId(state, space, records.records)
  if (!homeId || homeId === state.activeWorktreeId) {
    return null
  }
  return {
    space,
    homeId,
    width: records.paneWidth[space] ?? DEFAULT_PANE_WIDTH,
    full: Boolean(pane.full[space])
  }
}

/** True for the workspace shown in the side pane: its browser keys answer only events aimed at it. */
export function isSpaceSidePaneWorktree(worktreeId: string): boolean {
  return spaceSidePane(useAppStore.getState())?.homeId === worktreeId
}

/** Shows a space tab: in its own workspace when you are there, else in the side pane. */
export function showSpaceTab(space: SpaceId, homeId: string, browserTabId: string): void {
  const state = useAppStore.getState()
  const inSpace = spaceOfWorktree(state, state.activeWorktreeId) === space
  if (inSpace && state.activeWorktreeId !== homeId && useSpaces.getState().on) {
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
