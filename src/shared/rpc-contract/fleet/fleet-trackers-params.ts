// Forca fork: params for the `fleetTrackers.*` runtime methods (fleet/plans/task-trackers.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { isTrackerAdapterId, type TrackerAdapterId } from '../../fleet/trackers/tracker-types'
import {
  GOAL_APPROVALS,
  GOAL_COLORS,
  GOAL_HORIZONS,
  GOAL_KINDS
} from '../../fleet/trackers/goal-types'
import { parseTaskTime } from '../../fleet/trackers/task-time'

// Factories, not constants: each schema is built lazily, the first time a method parses params.
const adapterId = () => z.custom<TrackerAdapterId>(isTrackerAdapterId, 'Unknown tracker')
const id = () => z.string().trim().min(1).max(512)
const date = () => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
/** A full ISO time, as the CLI sends it after reading a day or a time. */
const isoTime = () =>
  z
    .string()
    .max(64)
    .refine(
      (value) => parseTaskTime(value) === value,
      'Use an ISO time like 2025-03-14T09:30:00.000Z'
    )
const taskRef = () => z.object({ adapter: adapterId(), sourceId: id(), id: id() })
/** Who makes a change. Forca's own automatic moves never come over the wire. */
const actor = () =>
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('person') }),
    z.object({
      type: z.literal('agent'),
      agent: z.string().trim().min(1).max(64),
      sessionId: id().optional()
    })
  ])
const option = () => z.string().trim().min(1).max(2000)
const taskPatch = () =>
  z.object({
    title: z.string().trim().min(1).max(1024).optional(),
    descriptionMarkdown: z.string().max(200_000).optional(),
    statusId: id().optional(),
    assigneeId: id().nullable().optional(),
    labels: z.array(z.string().trim().min(1).max(128)).max(64).optional(),
    priority: z.string().trim().max(64).nullable().optional(),
    due: date().nullable().optional(),
    goalId: id().nullable().optional(),
    blockedReason: z.string().max(2000).nullable().optional(),
    waitsOn: z.array(taskRef()).max(20).optional(),
    cameFrom: taskRef().nullable().optional(),
    chatId: id().optional(),
    unlinkChatId: id().optional(),
    doneAt: isoTime().nullable().optional(),
    actor: actor().optional(),
    decision: z
      .object({
        options: z.array(option()).max(20),
        recommended: z.number().int().min(0).max(19).optional()
      })
      .optional(),
    check: z.object({ steps: z.array(option()).max(50) }).optional()
  })

export const FleetTrackerAdapterParams = lazyZodSchema(() => z.object({ adapter: adapterId() }))

export const FleetTrackerSourceParams = lazyZodSchema(() =>
  z.object({ adapter: adapterId(), sourceId: id() })
)

export const FleetTrackerSearchParams = lazyZodSchema(() =>
  z.object({
    adapter: adapterId(),
    query: z.object({
      sourceId: id(),
      text: z.string().max(512).optional(),
      statusIds: z.array(id()).max(64).optional(),
      categories: z
        .array(z.enum(['todo', 'doing', 'done']))
        .max(3)
        .optional(),
      assigneeId: id().nullable().optional(),
      label: z.string().max(128).optional(),
      goalId: id().nullable().optional(),
      cursor: z.string().max(2048).nullable().optional(),
      limit: z.number().int().min(1).max(200).optional()
    })
  })
)

export const FleetTrackerTaskRefParams = lazyZodSchema(() => z.object({ ref: taskRef() }))

export const FleetTrackerUpdateParams = lazyZodSchema(() =>
  z.object({ ref: taskRef(), patch: taskPatch() })
)

export const FleetTrackerCreateParams = lazyZodSchema(() =>
  z.object({
    adapter: adapterId(),
    task: taskPatch().extend({
      sourceId: id(),
      title: z.string().trim().min(1).max(1024),
      createdAt: isoTime().optional()
    })
  })
)

export const FleetTrackerAddCommentParams = lazyZodSchema(() =>
  z.object({
    ref: taskRef(),
    bodyMarkdown: z.string().trim().min(1).max(100_000),
    at: isoTime().optional(),
    actor: actor().optional()
  })
)

/** A Verify task's result (fleet/plans/tasks-redesign.md, Data changes 2). */
export const FleetTrackerCheckResultParams = lazyZodSchema(() =>
  z.object({
    ref: taskRef(),
    outcome: z.enum(['passed', 'failed']),
    note: z.string().trim().max(20_000).optional(),
    actor: actor().optional()
  })
)

export const FleetTrackerDeleteParams = lazyZodSchema(() =>
  z.object({ adapter: adapterId(), sourceId: id(), ids: z.array(id()).min(1).max(2000) })
)

// Times stay as typed here; the import checks each one and names the item when one is wrong.
const importText = (max: number) => z.string().max(max)
export const FleetTrackerImportParams = lazyZodSchema(() =>
  z.object({
    adapter: adapterId(),
    sourceId: id(),
    dryRun: z.boolean(),
    items: z
      .array(
        z.object({
          key: importText(128).optional(),
          title: z.string().trim().min(1).max(1024),
          body: importText(200_000).optional(),
          status: importText(64).optional(),
          assignee: importText(512).optional(),
          labels: z.array(z.string().max(128)).max(64).optional(),
          priority: importText(64).optional(),
          due: importText(32).optional(),
          goal: importText(512).optional(),
          feature: importText(512).optional(),
          blocked: importText(2000).optional(),
          from: importText(1024).optional(),
          waitsOn: z.array(importText(1024)).max(64).optional(),
          createdAt: importText(64).optional(),
          doneAt: importText(64).optional(),
          updatedAt: importText(64).optional(),
          comments: z
            .array(
              z.object({
                body: z.string().trim().min(1).max(100_000),
                at: importText(64).optional(),
                author: importText(256).optional()
              })
            )
            .max(1000)
            .optional()
        })
      )
      .min(1)
      .max(2000),
    features: z
      .array(
        z.object({
          key: importText(128).optional(),
          name: z.string().trim().min(1).max(200),
          description: importText(20_000).optional(),
          log: z
            .array(
              z.object({
                body: z.string().trim().min(1).max(100_000),
                at: importText(64).optional(),
                author: importText(256).optional()
              })
            )
            .max(1000)
            .optional()
        })
      )
      .max(500)
      .optional()
  })
)

export const FleetTrackerAsanaConnectParams = lazyZodSchema(() =>
  z.object({ token: z.string().trim().min(8).max(512) })
)

export const FleetTrackerCustomConfigParams = lazyZodSchema(() =>
  z.object({
    custom: z.object({
      id: z
        .string()
        .regex(/^[A-Za-z0-9_-]{1,64}$/, 'Use letters, numbers, - and _ only')
        .optional(),
      name: z.string().trim().min(1).max(64),
      command: z.string().trim().min(1).max(4096),
      args: z.array(z.string().max(4096)).max(64),
      cwd: z.string().trim().max(4096).nullable(),
      env: z.record(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/), z.string().max(8192))
    })
  })
)

export const FleetTrackerRemoveCustomParams = lazyZodSchema(() =>
  z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) })
)

export const FleetTrackerLocalStoreParams = lazyZodSchema(() =>
  z.object({
    repoId: id(),
    kind: z.enum(['app', 'repo']),
    /** For 'repo': relative to the project, `~/...`, or absolute; default `.orca/tasks`. */
    folder: z.string().trim().max(1024).nullable().optional()
  })
)

/** A project's new task key prefix, like AVO (fleet/plans/task-keys-features.md). */
export const FleetTrackerLocalPrefixParams = lazyZodSchema(() =>
  z.object({
    repoId: id(),
    prefix: z.string().trim().min(2).max(6)
  })
)

export const FleetTrackerSaveGoalParams = lazyZodSchema(() =>
  z.object({
    goal: z.object({
      id: id().optional(),
      name: z.string().trim().min(1).max(200).optional(),
      description: z.string().max(20_000).optional(),
      color: z.enum(GOAL_COLORS).nullable().optional(),
      targetDate: date().nullable().optional(),
      done: z.boolean().optional(),
      approval: z.enum(GOAL_APPROVALS).optional(),
      planChat: id().nullable().optional(),
      sentBack: z.string().trim().min(1).max(20_000).nullable().optional(),
      kind: z.enum(GOAL_KINDS).optional(),
      projectId: id().nullable().optional(),
      featureId: id().nullable().optional(),
      horizon: z.enum(GOAL_HORIZONS).nullable().optional(),
      order: z.number().finite().nullable().optional()
    })
  })
)

export const FleetTrackerGoalIdParams = lazyZodSchema(() => z.object({ id: id() }))

/** A note for a goal's log; `at` keeps when it was first written. */
export const FleetTrackerAddGoalLogParams = lazyZodSchema(() =>
  z.object({
    id: id(),
    bodyMarkdown: z.string().trim().min(1).max(100_000),
    at: isoTime().optional()
  })
)

export const FleetTrackerScopeParams = lazyZodSchema(() =>
  z.object({ kind: z.enum(['goal', 'project']), id: id() })
)

export const FleetTrackerChatWorkParams = lazyZodSchema(() => z.object({ chatId: id() }))

export const FleetTrackerWorkspaceIdsParams = lazyZodSchema(() =>
  z.object({ ids: z.array(z.string().min(1).max(4096)).max(500) })
)

/** Undo one tidy receipt (fleet/plans/task-keys-features.md, phase 5). */
export const FleetTrackerUndoTidyParams = lazyZodSchema(() => z.object({ id: id() }))
