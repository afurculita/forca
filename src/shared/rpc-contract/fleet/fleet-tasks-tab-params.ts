// Forca fork: params for the Tasks tab's runtime methods: Roadmap, chat facts, decisions and
// activity (fleet/plans/tasks-redesign.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { GOAL_HORIZONS } from '../../fleet/trackers/goal-types'
import { parseTaskTime } from '../../fleet/trackers/task-time'

const id = () => z.string().trim().min(1).max(512)
const isoTime = () =>
  z
    .string()
    .max(64)
    .refine(
      (value) => parseTaskTime(value) === value,
      'Use an ISO time like 2025-03-14T09:30:00.000Z'
    )

export const FleetTasksProjectParams = lazyZodSchema(() => z.object({ projectId: id() }))

/** A Roadmap drag: the plan's column and its place there; null horizon goes back to derived. */
export const FleetTasksSetHorizonParams = lazyZodSchema(() =>
  z.object({
    id: id(),
    horizon: z.enum(GOAL_HORIZONS).nullable(),
    order: z.number().finite().nullable().optional()
  })
)

export const FleetTasksChatFactsParams = lazyZodSchema(() =>
  z.object({ sessionIds: z.array(id()).max(200) })
)

export const FleetTasksActivityParams = lazyZodSchema(() =>
  z.object({
    projectId: id(),
    since: isoTime().optional(),
    until: isoTime().optional(),
    /** The reader's time zone, minutes east of UTC. */
    offsetMinutes: z.number().int().min(-840).max(840).optional()
  })
)
