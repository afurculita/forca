// Forca fork: which workspaces work on which overview task, and what their agents are doing.
import { useEffect, useMemo } from 'react'
import { useAppStore } from '@/store'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { useWorktreeActivityStatuses } from '@/components/sidebar/workspace-card/activity/use-worktree-activity-statuses'
import type { WorkspaceAttachment, Worktree } from '../../../../../shared/worktree/types'
import type { WorktreeStatus } from '../../../../../shared/worktree/row-display/worktree-status-rollup'
import { isWorktreeRetiredByRemoval } from '../../../../../shared/worktree/removal/removal-visibility'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import { linkedFleetItems } from '../work/fleet-task-links'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'

/** A workspace working on a task the overview does not list (an Asana or Custom task). */
export type OtherTrackerWork = { worktree: Worktree; item: WorkspaceAttachment }

export type TaskWork = {
  /** Workspaces by task link. */
  byTask: Map<string, Worktree[]>
  other: OtherTrackerWork[]
  statuses: Map<string, WorktreeStatus>
  needsYou: (task: FleetTaskSummary) => boolean
}

// Orca refreshes PR state only for workspaces on screen; the Tasks page is not one of them.
const PR_REFRESH_MS = 120_000

export function useTaskWork(tasks: readonly FleetTaskSummary[]): TaskWork {
  const worktreesByRepo = useAppStore(selectWorktreesByRepo)
  const { byTask, other } = useMemo(() => {
    const keyOf = new Map<string, string>()
    for (const task of tasks) {
      const key = fleetTaskUri(task.ref)
      keyOf.set(key, key)
      if (task.url) {
        keyOf.set(task.url, key)
      }
    }
    const linked = new Map<string, Worktree[]>()
    const rest: OtherTrackerWork[] = []
    for (const worktree of Object.values(worktreesByRepo).flat()) {
      if (worktree.isArchived || isWorktreeRetiredByRemoval(worktree)) {
        continue
      }
      for (const item of linkedFleetItems(worktree)) {
        const ref = refFromFleetTaskUri(item.url)
        const byUrl = item.url ? keyOf.get(item.url) : undefined
        const key = byUrl ?? (ref ? keyOf.get(fleetTaskUri(ref)) : undefined)
        if (key) {
          linked.set(key, [...(linked.get(key) ?? []), worktree])
        } else if (ref?.adapter !== 'local') {
          rest.push({ worktree, item })
        }
      }
    }
    return { byTask: linked, other: rest }
  }, [tasks, worktreesByRepo])

  const ids = useMemo(
    () => [
      ...new Set([
        ...[...byTask.values()].flat().map((worktree) => worktree.id),
        ...other.map((work) => work.worktree.id)
      ])
    ],
    [byTask, other]
  )
  const statuses = useWorktreeActivityStatuses(ids)

  const idsKey = ids.join('\n')
  useEffect(() => {
    const refresh = (): void => {
      const enqueue = useAppStore.getState().enqueueGitHubPRRefresh
      idsKey
        .split('\n')
        .filter(Boolean)
        .forEach((id) => enqueue(id, 'visible', 10))
    }
    // At once, then every two minutes while the window shows.
    return installWindowVisibilityInterval({ run: refresh, intervalMs: PR_REFRESH_MS })
  }, [idsKey])

  const needsYou = (task: FleetTaskSummary): boolean =>
    (byTask.get(fleetTaskUri(task.ref)) ?? []).some(
      (worktree) => statuses.get(worktree.id) === 'permission'
    )
  return { byTask, other, statuses, needsYou }
}
