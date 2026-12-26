// Forca fork: the Roadmap: each plan in Now, Next, Later or Done, with one block per phase
// (fleet/plans/tasks-redesign.md, "Roadmap" and data change 3).
import type { FleetGoal } from './goal-types'
import type { FleetTaskRef, FleetTaskSummary, TaskStatusCategory } from './tracker-types'
import { workKind } from './work-kinds'

export type RoadmapColumn = 'now' | 'next' | 'later' | 'done'

/** One phase block on a plan's bar. */
export type RoadmapPhase = {
  ref: FleetTaskRef
  key: string
  title: string
  /** Null when the tracker gave no status. */
  category: TaskStatusCategory | null
  status: string | null
  blocked: boolean
}

export type RoadmapPlan = {
  goal: FleetGoal
  column: RoadmapColumn
  /** True when the column comes from the plan's horizon, not from its tasks. */
  pinned: boolean
  /** Phases in order; empty for an ideas list. */
  phases: RoadmapPhase[]
  progress: { done: number; total: number }
}

export type FleetRoadmap = {
  projectId: string
  /** Rows, in their order; plans with no known feature sit under none. */
  features: FleetGoal[]
  /** Every plan of the project, in Roadmap order. */
  plans: RoadmapPlan[]
}

type Task = Pick<FleetTaskSummary, 'status'>

/**
 * A done plan is Done whatever its horizon. Otherwise its horizon, else: a task in progress or in
 * review puts it in Now, a draft in Later, any other open plan in Next.
 */
export function roadmapColumn(
  goal: Pick<FleetGoal, 'done' | 'approval' | 'horizon'>,
  tasks: readonly Task[]
): RoadmapColumn {
  const allDone = tasks.length > 0 && tasks.every((task) => task.status?.category === 'done')
  if (goal.done || allDone) {
    return 'done'
  }
  if (goal.horizon) {
    return goal.horizon
  }
  if (tasks.some((task) => task.status?.category === 'doing')) {
    return 'now'
  }
  return goal.approval === 'draft' ? 'later' : 'next'
}

const PHASE_NUMBER = /\bphase\s+(\d+)/i

/** "Plan phase 2: x" sorts by its number; phases with none come after, oldest first. */
export function orderedPhases<
  T extends Pick<FleetTaskSummary, 'labels' | 'title' | 'createdAt' | 'key'>
>(tasks: readonly T[]): T[] {
  const number = (task: T) => Number(PHASE_NUMBER.exec(task.title)?.[1] ?? Infinity)
  return tasks
    .filter((task) => workKind(task) === 'phase')
    .sort(
      (a, b) =>
        number(a) - number(b) ||
        (a.createdAt ?? '').localeCompare(b.createdAt ?? '') ||
        a.key.localeCompare(b.key)
    )
}

/** Lowest order first; goals with none keep their saved order after them. */
export function byRoadmapOrder<T extends Pick<FleetGoal, 'order' | 'createdAt'>>(
  goals: readonly T[]
): T[] {
  return [...goals].sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) || a.createdAt.localeCompare(b.createdAt)
  )
}

export function roadmapPlan(goal: FleetGoal, tasks: readonly FleetTaskSummary[]): RoadmapPlan {
  const column = roadmapColumn(goal, tasks)
  return {
    goal,
    column,
    pinned: column !== 'done' && goal.horizon !== undefined,
    phases: orderedPhases(tasks).map((task) => ({
      ref: task.ref,
      key: task.key,
      title: task.title,
      category: task.status?.category ?? null,
      status: task.status?.label ?? null,
      blocked: task.planning?.blocked === true
    })),
    progress: {
      done: tasks.filter((task) => task.status?.category === 'done').length,
      total: tasks.length
    }
  }
}
