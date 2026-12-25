import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { useAgentDrive } from './agent-drive-store'
import { applyAgentDriveRoomRule } from './agent-drive-room-rule'

/** Drops pages that closed, so a held page is given back and the overview stays honest. */
function forgetClosedPages(
  state: Pick<AppState, 'browserPagesByWorkspace' | 'browserTabsByWorktree'>,
  previousPages: AppState['browserPagesByWorkspace']
): void {
  if (state.browserPagesByWorkspace === previousPages) {
    return
  }
  const drive = useAgentDrive.getState()
  const pageIds = Object.keys(drive.pages)
  if (pageIds.length === 0) {
    return
  }
  const open = new Set<string>()
  for (const [, pages] of ownWorkspaceEntries(state.browserPagesByWorkspace)) {
    for (const page of pages) {
      open.add(page.id)
    }
  }
  // A tab's own id names its first page too.
  for (const [, tabs] of ownWorkspaceEntries(state.browserTabsByWorktree)) {
    for (const tab of tabs) {
      open.add(tab.id)
    }
  }
  for (const id of pageIds) {
    if (!open.has(id)) {
      drive.forget(id)
    }
  }
}

/** Forca fork: starts following the pages agents drive. Called once when the window starts. */
export function registerFleetAgentDrive(): () => void {
  // A test window may stub window.api without it.
  const stopActivity =
    window.api.browser?.onAgentActivity?.((event) => {
      useAgentDrive.getState().onActivity(event)
      applyAgentDriveRoomRule(event)
    }) ?? (() => {})
  let previousPages = useAppStore.getState().browserPagesByWorkspace
  // Wakes on page writes only; the tabs record is read as it stands at that moment, as before.
  const stopPages = subscribeAppStoreKeys(['browserPagesByWorkspace'], () => {
    const state = useAppStore.getState()
    const before = previousPages
    previousPages = state.browserPagesByWorkspace
    forgetClosedPages(state, before)
  })
  return () => {
    stopActivity()
    stopPages()
  }
}
