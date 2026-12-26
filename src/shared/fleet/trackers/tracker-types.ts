/** Forca fork: shapes shared by the Asana, Local and Custom task trackers (fleet/plans/task-trackers.md). */
import type { TaskActor, TaskCheck, TaskDecision, TaskEvent } from './task-history'

export type TrackerAdapterId = 'asana' | 'local' | `custom:${string}`

export type TrackerCapability =
  | 'search'
  | 'get'
  | 'update'
  | 'create'
  | 'comments'
  | 'addComment'
  | 'fields'
  /** Goals, blocked and waits-on (fleet/plans/task-projects.md); Local only for now. */
  | 'planning'
  /** Remove tasks for good; Local only. */
  | 'delete'
  /** Many tasks from one JSON file, with their dates and comments; Local only. */
  | 'import'

export type TrackerDescription = {
  id: TrackerAdapterId
  label: string
  capabilities: TrackerCapability[]
}

export type TrackerStatus = {
  id: TrackerAdapterId
  label: string
  connected: boolean
  accountLabel: string | null
  error: string | null
  capabilities: TrackerCapability[]
}

/** A place tasks live: an Asana project, a Local store for one project, or a Custom script's list. */
export type TrackerSource = {
  id: string
  label: string
  /** Asana workspace name, Local store kind, and so on. */
  group: string | null
}

export type TaskStatusCategory = 'todo' | 'doing' | 'done'

export type TaskStatus = {
  id: string
  label: string
  category: TaskStatusCategory
}

export type TaskPerson = {
  id: string
  name: string
}

export type FleetTaskRef = {
  adapter: TrackerAdapterId
  sourceId: string
  id: string
}

export type FleetTask = {
  ref: FleetTaskRef
  /** Short label shown in lists and on workspace cards. */
  key: string
  title: string
  descriptionMarkdown: string
  status: TaskStatus | null
  assignee: TaskPerson | null
  labels: string[]
  priority: string | null
  /** ISO date (YYYY-MM-DD). */
  due: string | null
  url: string | null
  createdAt: string | null
  updatedAt: string | null
  /** When the task was closed; Local only, null while open or when nobody knows. */
  doneAt?: string | null
  /** Present when the tracker has the 'planning' capability. */
  planning?: TaskPlanning
  /** What happened and who did it, oldest first; Local only (fleet/plans/tasks-redesign.md). */
  history?: TaskEvent[]
  /** A Decide task's options and answer; Local only. */
  decision?: TaskDecision
  /** A Verify task's steps and result; Local only. */
  check?: TaskCheck
}

/** A task this one waits on, as far as this host can tell. `done: null` means unknown. */
export type WaitsOnTask = {
  ref: FleetTaskRef
  key: string | null
  title: string | null
  done: boolean | null
}

export type TaskPlanning = {
  goalId: string | null
  /** The reason, when someone marked the task blocked by hand. */
  blockedReason: string | null
  waitsOn: WaitsOnTask[]
  /** The task this one came from: side work found while doing it (fleet/plans/work-tracking.md). */
  cameFrom: WaitsOnTask | null
  /** Orca chats that made or changed the task, latest first (fleet/plans/work-tracking.md, C). */
  chats: string[]
  /** Marked blocked, or waiting on a task that is not known to be done. */
  blocked: boolean
}

export type FleetTaskSummary = Omit<FleetTask, 'descriptionMarkdown'>

export type TaskQuery = {
  sourceId: string
  text?: string
  statusIds?: string[]
  /** Status categories to keep; default hides nothing. */
  categories?: TaskStatusCategory[]
  assigneeId?: string | null
  label?: string
  /** Local only: tasks in this goal; null keeps those in no goal. */
  goalId?: string | null
  cursor?: string | null
  limit?: number
}

export type TaskPage = {
  tasks: FleetTaskSummary[]
  nextCursor: string | null
}

export type TaskPatch = {
  title?: string
  descriptionMarkdown?: string
  statusId?: string
  assigneeId?: string | null
  labels?: string[]
  priority?: string | null
  due?: string | null
  goalId?: string | null
  /** A reason marks the task blocked; null or blank clears it. */
  blockedReason?: string | null
  waitsOn?: FleetTaskRef[]
  /** The task this one came from; null clears it. */
  cameFrom?: FleetTaskRef | null
  /** The Orca chat making this change; it joins the task's chats. Not a change by itself. */
  chatId?: string
  /** An Orca chat that no longer works on the task; it leaves the task's chats. Local only. */
  unlinkChatId?: string
  /**
   * When the task was closed (ISO time). Local only. Setting it on an open task also moves it
   * to Done; null clears it. Without it, moving into a done status stamps the current time.
   */
  doneAt?: string | null
  /** Who makes this change; the person when left out, an agent when `chatId` is set. */
  actor?: TaskActor
  /** A new Decide task's options; Local only. */
  decision?: Pick<TaskDecision, 'options' | 'recommended'>
  /** A new Verify task's steps; Local only. */
  check?: Pick<TaskCheck, 'steps'>
}

export type NewTask = TaskPatch & {
  sourceId: string
  title: string
  /** When the task was made (ISO time), for tasks brought over from another tool. Local only. */
  createdAt?: string
}

/** Options for a new comment. */
export type NewComment = {
  /** When it was written (ISO time), for comments brought over from another tool. Local only. */
  at?: string
  /** Who writes it; the person when left out. */
  actor?: TaskActor
}

/** One comment in an import file. */
export type TaskImportComment = {
  body: string
  at?: string
  author?: string
}

/**
 * One task in an import file (`orca fleet-tasks import`). Status, priority and goal match by
 * name or id. `from` and `waitsOn` take another item's `key`, a key like LOCAL-12, or a
 * forca-task:/// link.
 */
export type TaskImportItem = {
  key?: string
  title: string
  body?: string
  status?: string
  assignee?: string
  labels?: string[]
  priority?: string
  due?: string
  goal?: string
  /** A feature of the project (name or id), or the key of one in the file's `features`. */
  feature?: string
  blocked?: string
  from?: string
  waitsOn?: string[]
  createdAt?: string
  doneAt?: string
  updatedAt?: string
  comments?: TaskImportComment[]
}

/** A feature an import file brings; one with the same name in the project is reused. */
export type TaskImportFeature = {
  key?: string
  name: string
  description?: string
  /** Notes for the feature's log; a note already there (same text and time) is skipped. */
  log?: TaskImportComment[]
}

export type TaskImportResult = {
  dryRun: boolean
  /** The file's features: made (or that would be made), or found in the project already. */
  features: { name: string; created: boolean; log: number }[]
  /** The tasks made, or that would be made, in file order. */
  tasks: { key: string; itemKey: string | null; title: string; status: string; comments: number }[]
}

export type TaskComment = {
  id: string
  /** A name as old tasks kept it; `actor` says who it was when known. */
  author: string
  bodyMarkdown: string
  createdAt: string
  actor?: TaskActor
}

export type TrackerFields = {
  statuses: TaskStatus[]
  people: TaskPerson[]
  labels: string[]
  priorities: string[]
}

export type LocalStoreKind = 'app' | 'repo'

export type CustomTrackerConfig = {
  /** Stable id; the adapter id is `custom:<id>`. */
  id: string
  name: string
  command: string
  args: string[]
  cwd: string | null
  env: Record<string, string>
}

export type FleetTrackersConfig = {
  version: 1
  custom: CustomTrackerConfig[]
  /**
   * Repo id → where its Local tasks live. Missing means the project's own folder
   * (DEFAULT_LOCAL_TASK_FOLDER), or the app data folder when it kept tasks there before.
   */
  localStores: Record<string, LocalStoreKind>
  /**
   * Repo id → the folder of a 'repo' store: relative to the project folder, or absolute (another
   * git repo, say). Missing means DEFAULT_LOCAL_TASK_FOLDER.
   */
  localFolders: Record<string, string>
  /** Repo id → its task key prefix, like FOR in FOR-12 (fleet/plans/task-keys-features.md). */
  localKeys: Record<string, LocalKeys>
}

/** A project's task key prefix, and the prefixes it had before, which keep working. */
export type LocalKeys = {
  prefix: string
  /** Older prefixes, newest first. LOCAL is always a second name too and is not listed. */
  old: string[]
}

/** Where a project's task files go when no folder was chosen. */
export const DEFAULT_LOCAL_TASK_FOLDER = '.orca/tasks'

/** What changing a project's task store did with the tasks already there. */
export type LocalStoreMove = {
  /** Tasks moved from the old place to the new one. */
  moved: number
  /** Tasks left in the old place because the new one already had tasks. */
  leftBehind: number
  /** Tasks the new place already had. */
  found: number
  /** The folder as saved: relative to the project when inside it; null for app data. */
  folder: string | null
}

export const EMPTY_FLEET_TRACKERS_CONFIG: FleetTrackersConfig = {
  version: 1,
  custom: [],
  localStores: {},
  localFolders: {},
  localKeys: {}
}

export function customAdapterId(configId: string): TrackerAdapterId {
  return `custom:${configId}`
}

export function isTrackerAdapterId(value: unknown): value is TrackerAdapterId {
  return (
    value === 'asana' ||
    value === 'local' ||
    (typeof value === 'string' && /^custom:[A-Za-z0-9_-]{1,64}$/.test(value))
  )
}

/** Link for a task with no web page (Local, most Custom scripts); unique per task. */
export function fleetTaskUri(ref: FleetTaskRef): string {
  return `forca-task:///${[ref.adapter, ref.sourceId, ref.id].map(encodeURIComponent).join('/')}`
}
