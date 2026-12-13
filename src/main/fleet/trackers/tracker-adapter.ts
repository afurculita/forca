import type {
  FleetTask,
  NewTask,
  TaskComment,
  TaskPage,
  TaskPatch,
  TaskQuery,
  TrackerDescription,
  TrackerFields,
  TrackerSource,
  TrackerStatus
} from '../../../shared/fleet/trackers/tracker-types'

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
  addComment?(sourceId: string, id: string, bodyMarkdown: string): Promise<TaskComment>
  fields?(sourceId: string): Promise<TrackerFields>
}

export class TrackerUserError extends Error {
  override name = 'TrackerUserError'
}
