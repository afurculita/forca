import type {
  FleetTask,
  NewComment,
  NewTask,
  TaskComment,
  TaskImportFeature,
  TaskImportItem,
  TaskImportResult,
  TaskPage,
  TaskPatch,
  TaskQuery,
  TrackerDescription,
  TrackerFields,
  TrackerSource,
  TrackerStatus
} from '../../../shared/fleet/trackers/tracker-types'
import type { CheckOutcome, TaskActor } from '../../../shared/fleet/trackers/task-history'

/** What every Forca task tracker implements. Optional parts match a missing capability. */
export type TrackerAdapter = {
  describe(): Promise<TrackerDescription>
  status(): Promise<TrackerStatus>
  sources(): Promise<TrackerSource[]>
  search(query: TaskQuery): Promise<TaskPage>
  get(sourceId: string, id: string): Promise<FleetTask>
  update?(sourceId: string, id: string, patch: TaskPatch): Promise<FleetTask>
  create?(task: NewTask): Promise<FleetTask>
  comments?(sourceId: string, id: string): Promise<TaskComment[]>
  addComment?(
    sourceId: string,
    id: string,
    bodyMarkdown: string,
    options?: NewComment
  ): Promise<TaskComment>
  fields?(sourceId: string): Promise<TrackerFields>
  /** Saves a Verify task's result and closes it; Local only. */
  recordCheck?(
    sourceId: string,
    id: string,
    result: { outcome: CheckOutcome; note?: string },
    actor?: TaskActor
  ): Promise<FleetTask>
  /** Removes tasks for good; all or nothing. */
  delete?(sourceId: string, ids: string[]): Promise<{ key: string; title: string }[]>
  /** Makes many tasks at once; all or nothing. A dry run checks the file and saves nothing. */
  importTasks?(
    sourceId: string,
    items: TaskImportItem[],
    dryRun: boolean,
    features?: TaskImportFeature[]
  ): Promise<TaskImportResult>
}

export class TrackerUserError extends Error {
  override name = 'TrackerUserError'
}
