// Forca fork (FOR-543): every way into Forca's Tasks (the sidebar Tasks row and button, Cmd-K, a
// forca-task:// link, a Work row, openTaskPage for the fleet source) shows the workspace's Tasks
// tab and moves inside it. A task or plan of another project opens in a workspace of that project.
import { useAppStore } from '@/store'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { fleetTaskUri, type FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import { openForcaPageTab } from '../../forca-url/page-tab/open-page-tab'
import { showProjectWorkspace } from '../../forca-url/forca-url-project'
import { fleetTrackersClient } from '../fleet-trackers-client'
import type { TasksTabPage, TasksTabView } from './tasks-tab-nav'
import { EMPTY_TASKS_TAB, useTasksTabs } from './tasks-tab-store'
import { TASKS_TAB_URL } from './tasks-tab-fixed'

export type TasksTabTarget = {
  /** The project the place belongs to; null or absent: the workspace on screen. */
  projectId?: string | null
  view?: TasksTabView
  page?: TasksTabPage
}

/** The workspace to show the tab in: the one on screen, else one of the project's. */
function workspaceFor(projectId: string | null | undefined): string | null {
  const active = useAppStore.getState().activeWorktreeId
  if (!projectId || (active && getRepoIdFromWorktreeId(active) === projectId)) {
    return active
  }
  return showProjectWorkspace(projectId) ?? active
}

/**
 * Shows the Tasks tab (made on demand) at the target. False when no workspace can hold it; the
 * caller then opens the full-window Tasks page as before.
 */
export function openTasksTab(target: TasksTabTarget = {}): boolean {
  const worktreeId = workspaceFor(target.projectId)
  if (!worktreeId) {
    return false
  }
  if (target.view || target.page) {
    const tabs = useTasksTabs.getState()
    const current = tabs.byWorkspace[worktreeId] ?? EMPTY_TASKS_TAB
    tabs.go(worktreeId, {
      view: target.view ?? current.place.view,
      page: target.page ?? null
    })
  }
  if (useAppStore.getState().activeView === 'settings') {
    useAppStore.getState().closeSettingsPage()
  }
  return openForcaPageTab(TASKS_TAB_URL, { keepPlace: true })
}

/** A Local task's project is its source; other trackers' tasks open where you are. */
export function projectOfTaskRef(ref: FleetTaskRef): string | null {
  return ref.adapter === 'local' ? ref.sourceId : null
}

export function openTaskInTasksTab(ref: FleetTaskRef, key?: string | null): boolean {
  return openTasksTab({
    projectId: projectOfTaskRef(ref),
    page: { kind: 'task', key: key || fleetTaskUri(ref) }
  })
}

/** The goal's project, when this computer has the goal; null for every project or unknown. */
async function goalProject(goalId: string): Promise<string | null> {
  try {
    const goals = await fleetTrackersClient({ kind: 'local' }).goals()
    return goals.find((goal) => goal.id === goalId)?.projectId ?? null
  } catch {
    return null
  }
}

export async function openPlanInTasksTab(goalId: string): Promise<boolean> {
  const projectId = await goalProject(goalId)
  return openTasksTab({ projectId, page: { kind: 'plan', goalId } })
}

/** The store's openTaskPage asks here: a bare open or one of the fleet source shows the tab. */
export function opensTasksTab(requested: { readonly taskSource?: string }, keys: number): boolean {
  const forca = requested.taskSource === undefined ? keys === 0 : requested.taskSource === 'fleet'
  return forca && openTasksTab()
}
