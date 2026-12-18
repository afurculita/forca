import type { AppState } from './types'
import { installTerminalParkingInputs } from './terminals/parking/terminal-parking-input-transitions'
import { installPRAutoRefreshCadenceObserver } from './github/refresh/pr-auto-refresh-cadence-observer'
import { installTabGroupScopedStateRetirement } from '@/lib/workspace/tabs/tab-group-scoped-state'
import { installDiffCommentFailureOwnerRetirement } from './slices/diff-comments/diff-comment-failure-owners'
import { installAgentTurnRecentActivity } from './slices/worktrees/session/agent-turn-recent-activity'
import { installCustomAgentRegistryObserver } from './slices/settings/custom-agent-registry-observer'
// Forca fork: fleet tasks follow their workspaces' work (fleet/plans/task-projects.md).
import { installFleetAutoStatus } from '@/fleet/trackers/work/fleet-auto-status-observer'
import { installFleetShowTrackersOnce } from '@/fleet/trackers/settings/fleet-show-trackers-once'
import { installFleetTidy } from '@/fleet/trackers/tidy/fleet-tidy-observer'

export type StoreObserverHost = {
  getState: () => AppState
  subscribe: (listener: (state: AppState, previous: AppState) => void) => () => void
}

/** Observers installed once at store creation, before app consumers subscribe; none may wrap `set`. */
type StoreObserverInstaller = (store: StoreObserverHost) => void

export const STORE_OBSERVER_INSTALLERS: readonly StoreObserverInstaller[] = [
  installTerminalParkingInputs,
  installPRAutoRefreshCadenceObserver,
  installTabGroupScopedStateRetirement,
  installDiffCommentFailureOwnerRetirement,
  installAgentTurnRecentActivity,
  installCustomAgentRegistryObserver,
  installFleetAutoStatus,
  installFleetShowTrackersOnce,
  installFleetTidy
]
