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
  /**
   * A goal a chat plans starts as a draft; its phases start once the user approves it
   * (fleet/plans/work-in-forca.md, phase D). Goals saved before this count as approved.
   */
  approval: GoalApproval
  /** The chat that created the goal, which hears when the user sends the plan back. */
  planChat: string | null
  /** What the user asked to change when they last sent the plan back; cleared on approval. */
  sentBack: string | null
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
  approval?: GoalApproval
  planChat?: string | null
  sentBack?: string | null
}

export const GOAL_APPROVALS = ['draft', 'approved'] as const

export type GoalApproval = (typeof GOAL_APPROVALS)[number]

export const isDraftGoal = (goal: Pick<FleetGoal, 'approval'>): boolean => goal.approval === 'draft'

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
