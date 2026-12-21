// Forca fork (fleet/plans/start-box-results.md, step 2): ⇧Enter in the Start box opens a result in
// the background. The open path shows the new tab as usual; once it does, the view that was on
// screen in that pane is shown again, so the new tab waits behind it.
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'

/** ⇧Enter: the new tab opens behind the view on screen, which stays shown in its pane. */
export type StartBoxBackground = { groupId: string; tabId: string }

/** How long the new tab has to come on screen; after that it is left alone. */
const SHOW_WAIT_MS = 2000

function shownIn(state: AppState, worktreeId: string, groupId: string): string | null {
  return (
    state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  )
}

export function keepStartBoxTabInBackground(
  worktreeId: string,
  background: StartBoxBackground,
  newTabId: string
): void {
  let done = false
  const stop = (): void => {
    done = true
    unsubscribe()
    window.clearTimeout(timer)
  }
  const showPrevious = (state: AppState): void => {
    if (done || shownIn(state, worktreeId, background.groupId) !== newTabId) {
      return
    }
    stop()
    const stillOpen = (state.unifiedTabsByWorktree[worktreeId] ?? []).some(
      (tab) => tab.id === background.tabId
    )
    if (stillOpen) {
      state.activateTab(background.tabId, { worktreeId, recordFocus: false })
    }
  }
  const unsubscribe = useAppStore.subscribe(showPrevious)
  const timer = window.setTimeout(stop, SHOW_WAIT_MS)
  // The tab may already be on screen: the watcher runs inside the store update that added it.
  queueMicrotask(() => showPrevious(useAppStore.getState()))
}
