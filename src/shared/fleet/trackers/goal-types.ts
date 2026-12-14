// Forca fork: goals group Local tasks across projects (fleet/plans/task-projects.md).

export type FleetGoal = {
  id: string
  name: string
  description: string
  /** Null means the default color. */
  color: GoalColor | null
  /** ISO date (YYYY-MM-DD). */
  targetDate: string | null
  done: boolean
  createdAt: string
  updatedAt: string
}

/** Create when `id` is missing; otherwise change only the given fields. */
export type FleetGoalInput = {
  id?: string
  name?: string
  description?: string
  color?: GoalColor | null
  targetDate?: string | null
  done?: boolean
}

export const GOAL_COLORS = [
  'blue',
  'green',
  'amber',
  'red',
  'violet',
  'pink',
  'teal',
  'gray'
] as const

export type GoalColor = (typeof GOAL_COLORS)[number]
