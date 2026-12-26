// Forca fork: open a task or a goal's page in the workspace's Tasks tab from anywhere in the app
// (FOR-543); with no workspace to hold the tab, on the full-window Tasks page as before.
import { useAppStore } from '@/store'
import type { FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import { requestFleetScopeOpen, requestFleetTaskOpen } from '../task-page/fleet-task-open-request'
import { openPlanInTasksTab, openTaskInTasksTab, openTasksTab } from '../tasks-tab/open-tasks-tab'

function openFullPage(): void {
  useAppStore.getState().openTaskPage({ taskSource: 'fleet' }, { recordTasksInteraction: false })
}

/** The Tasks tab as it was last left. */
export function openFleetTasksPage(): void {
  if (!openTasksTab()) {
    openFullPage()
  }
}

export function openFleetTaskPage(ref: FleetTaskRef, key?: string | null): void {
  if (!openTaskInTasksTab(ref, key)) {
    requestFleetTaskOpen(ref)
    openFullPage()
  }
}

export function openFleetGoalPage(goalId: string): void {
  void openPlanInTasksTab(goalId).then((opened) => {
    if (!opened) {
      requestFleetScopeOpen({ kind: 'goal', id: goalId })
      openFullPage()
    }
  })
}
