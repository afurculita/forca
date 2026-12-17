// Forca fork: "Park other tabs" (fleet/plans/focus-tools.md, step 4). At a session's start, the
// browser tabs of the open workspace that are not on screen close and wait in a list, like OneTab;
// "Reopen all" brings them back. Tabs kept loaded, pinned or opened by a chat stay where they are.
import { useAppStore } from '@/store'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { tidyCandidates } from '../browser/sidebar-tabs/tab-tidy-actions'
import { useKeepLoaded } from '../browser/keep-loaded/keep-loaded-store'
import { useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { useFocusLog, type ParkedTab } from './focus-log-store'

type Parkable = { tabId: string; entityId: string; tab: ParkedTab }

/** The browser tabs "Park other tabs" would close now. */
export function parkableTabs(now: number): Parkable[] {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return []
  }
  const candidates = tidyCandidates(
    state,
    [worktreeId],
    useChatTabOwners.getState().byWorkspace,
    useKeepLoaded.getState().kept
  ).filter(
    (candidate) =>
      candidate.contentType === 'browser' &&
      !candidate.shown &&
      !candidate.kept &&
      candidate.owner === null &&
      candidate.address !== null &&
      /^https?:/.test(candidate.address)
  )
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  return candidates.flatMap((candidate) => {
    const tab = tabs.find((entry) => entry.id === candidate.tabId)
    if (!tab || !candidate.address) {
      return []
    }
    return [
      {
        tabId: tab.id,
        entityId: tab.entityId,
        tab: {
          id: createNonSecureContextUuid(),
          worktreeId,
          url: candidate.address,
          title: tab.customLabel || tab.label || candidate.address,
          at: now
        }
      }
    ]
  })
}

/** How many tabs "Park other tabs" would close now. */
export function parkableTabCount(): number {
  return parkableTabs(0).length
}

/** Closes the tabs and keeps them in the parked list. Returns how many. */
export function parkOtherTabs(): number {
  const parkable = parkableTabs(Date.now())
  if (parkable.length === 0) {
    return 0
  }
  useFocusLog.getState().park(parkable.map((entry) => entry.tab))
  const state = useAppStore.getState()
  for (const entry of parkable) {
    state.closeBrowserTab(entry.entityId, { preserveWorktreeSelection: true })
  }
  return parkable.length
}

/** Opens every parked tab again, in the background, and empties the list. */
export function reopenParkedTabs(): void {
  const { parked, unpark } = useFocusLog.getState()
  const tabs = Object.values(parked).sort((a, b) => a.at - b.at)
  const state = useAppStore.getState()
  for (const tab of tabs) {
    state.createBrowserTab(tab.worktreeId, tab.url, { title: tab.title, activate: false })
  }
  unpark(tabs.map((tab) => tab.id))
}
