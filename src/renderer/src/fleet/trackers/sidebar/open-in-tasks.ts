// Forca fork: open a task or a goal's page on the fleet Tasks page from anywhere in the app.
import { useAppStore } from '@/store'
import type { FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import { requestFleetScopeOpen, requestFleetTaskOpen } from '../task-page/fleet-task-open-request'

/** The Tasks page as it was last left (overview, list or board). */
export function openFleetTasksPage(): void {
  useAppStore.getState().openTaskPage({ taskSource: 'fleet' }, { recordTasksInteraction: false })
}

export function openFleetTaskPage(ref: FleetTaskRef): void {
  requestFleetTaskOpen(ref)
  openFleetTasksPage()
}

export function openFleetGoalPage(goalId: string): void {
  requestFleetScopeOpen({ kind: 'goal', id: goalId })
  openFleetTasksPage()
}
