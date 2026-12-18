// Forca fork: each project's tasks in progress, for its icon badges and its peek.
import { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../shared/fleet/trackers/fleet-task-status-match'
import { fleetTrackersClient } from '../trackers/fleet-trackers-client'
import { linkedFleetItems } from '../trackers/work/fleet-task-links'
import { onFleetTasksChanged } from '../trackers/work/fleet-task-change-events'
import { useSpaceCatalog, type SpaceRows } from './space-data'
import type { SpaceCatalog } from './space-workspaces'
import {
  projectTasks,
  spaceActivity,
  type ActivityTask,
  type SpaceActivity
} from './space-activity'
import type { SpaceId } from './spaces-model'

// Tasks change outside this window too (the CLI, an agent); the Tasks overview polls as often.
const POLL_MS = 60_000

/** Window only: this computer's Local tasks, open or done lately (the Tasks overview's list). */
const useTaskList = create<{ tasks: readonly FleetTaskSummary[] }>(() => ({ tasks: [] }))

/** The same list for the command box's `#` search; filled while the sidebar is mounted. */
export function useLocalTaskList(): readonly FleetTaskSummary[] {
  return useTaskList((state) => state.tasks)
}

let loading = false

function loadTasks(): void {
  if (loading) {
    return
  }
  loading = true
  void fleetTrackersClient({ kind: 'local' })
    .overview()
    .then((overview) => useTaskList.setState({ tasks: overview.tasks }))
    // No trackers on this host: no task badges.
    .catch(() => undefined)
    .finally(() => {
      loading = false
    })
}

/** Keeps the task list current while spaces are on screen. Mount once, in the sidebar. */
export function useSpaceTaskLoader(): void {
  useEffect(() => {
    loadTasks()
    const stopPolling = installWindowVisibilityInterval({ run: loadTasks, intervalMs: POLL_MS })
    const stopListening = onFleetTasksChanged(loadTasks)
    return () => {
      stopPolling()
      stopListening()
    }
  }, [])
}

type SpaceTask = ActivityTask & { task: FleetTaskSummary }

function keysOf(url: string | null | undefined): string[] {
  const ref = url ? refFromFleetTaskUri(url) : null
  return [url, ref ? fleetTaskUri(ref) : null].filter((key): key is string => Boolean(key))
}

/**
 * Each space's tasks in progress. Reads the workspace records from the store when the tasks or the
 * catalog change, as the memo in useSpaceTasks asks.
 */
function spaceTasksFrom(
  tasks: readonly FleetTaskSummary[],
  catalog: SpaceCatalog
): ReadonlyMap<SpaceId, readonly FleetTaskSummary[]> {
  const all: SpaceTask[] = tasks.map((task) => ({
    task,
    keys: [...keysOf(task.url), fleetTaskUri(task.ref)],
    adapter: task.ref.adapter,
    sourceId: task.ref.sourceId,
    doing: task.status?.category === 'doing'
  }))
  const state = useAppStore.getState()
  const out = new Map<SpaceId, FleetTaskSummary[]>()
  for (const [space, workspaces] of catalog.bySpace) {
    const linked = new Set(
      workspaces.flatMap((workspace) => {
        const record = findWorktreeById(state, workspace.id)
        return record ? linkedFleetItems(record).flatMap((item) => keysOf(item.url)) : []
      })
    )
    const mine = projectTasks(all, space, linked)
    if (mine.length > 0) {
      out.set(
        space,
        mine.map((entry) => entry.task)
      )
    }
  }
  return out
}

/** Each project's tasks in progress: its own Local tasks and tasks linked to its workspaces. */
export function useSpaceTasks(): ReadonlyMap<SpaceId, readonly FleetTaskSummary[]> {
  const tasks = useTaskList((state) => state.tasks)
  const catalog = useSpaceCatalog()
  return useMemo(() => spaceTasksFrom(tasks, catalog), [tasks, catalog])
}

/** Every project's badge counts: agents working, chats waiting, tasks in progress. */
export function useSpaceActivity(rows: SpaceRows): ReadonlyMap<SpaceId, SpaceActivity> {
  const tasks = useSpaceTasks()
  return useMemo(() => spaceActivity(rows, tasks), [rows, tasks])
}
