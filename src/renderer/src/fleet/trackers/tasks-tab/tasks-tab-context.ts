// Forca fork (FOR-543): what every view and page in a workspace's Tasks tab shares: the workspace,
// the tracker client on its host, the project's data and how a task starts a chat.
import { createContext, useContext } from 'react'
import type { FleetScope } from '../../../../../shared/fleet/trackers/overview-types'
import type {
  FleetTask,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'

export type TasksTabShared = {
  worktreeId: string
  client: FleetTrackersClient
  /** The project's tasks and goals, kept current; null while loading. */
  scope: FleetScope | null
  reloadScope: () => void
  /** Starts a workspace or chat on the task, with its description as context. */
  startTask: (task: FleetTask | FleetTaskSummary) => void
}

export const TasksTabContext = createContext<TasksTabShared | null>(null)

export function useTasksTab(): TasksTabShared {
  const shared = useContext(TasksTabContext)
  if (!shared) {
    throw new Error('useTasksTab is used outside a Tasks tab')
  }
  return shared
}
