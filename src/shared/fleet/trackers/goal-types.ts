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
  /**
   * A plan is one run of work with phases and approval; a feature is a long-lived area of a
   * project that plans and tasks belong to (fleet/plans/task-keys-features.md, phase 2).
   */
  kind: GoalKind
  /** The project it belongs to; null means every project. */
  projectId: string | null
  /** For a plan: the feature it builds. Always null for a feature. */
  featureId: string | null
  /** Dated notes on how the goal went, oldest first. */
  log: GoalLogEntry[]
  /** A plan's Roadmap column as set by hand; absent: derived from its tasks (roadmap-types.ts). */
  horizon?: GoalHorizon
  /** Place among its siblings on the Roadmap, lowest first; absent sorts last. */
  order?: number
  createdAt: string
  updatedAt: string
}

/** One note in a goal's log: what happened, when, and who wrote it. */
export type GoalLogEntry = {
  id: string
  author: string
  body: string
  createdAt: string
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
  kind?: GoalKind
  projectId?: string | null
  featureId?: string | null
  /** Null goes back to the derived column. */
  horizon?: GoalHorizon | null
  order?: number | null
}

export const GOAL_HORIZONS = ['now', 'next', 'later'] as const

export type GoalHorizon = (typeof GOAL_HORIZONS)[number]

export const GOAL_KINDS = ['plan', 'feature'] as const

export type GoalKind = (typeof GOAL_KINDS)[number]

export const isFeature = (goal: Pick<FleetGoal, 'kind'>): boolean => goal.kind === 'feature'

/** The goals one project sees: its own and those for every project. */
export function goalsOfProject<T extends Pick<FleetGoal, 'projectId'>>(
  goals: readonly T[],
  projectId: string | null
): T[] {
  return projectId === null
    ? [...goals]
    : goals.filter((goal) => goal.projectId === null || goal.projectId === projectId)
}

/** A feature and the goal ids whose tasks count toward it: itself and its plans. */
export function featureGoalIds(goals: readonly FleetGoal[], featureId: string): string[] {
  return [featureId, ...goals.filter((goal) => goal.featureId === featureId).map((g) => g.id)]
}

export type GoalGroup<T> = { feature: T | null; plans: T[] }

/**
 * Plans grouped under their feature, features in the given order, then plans with no feature
 * (feature null). A feature with no plans still gets its group.
 */
export function groupByFeature<T extends Pick<FleetGoal, 'id' | 'kind' | 'featureId'>>(
  goals: readonly T[]
): GoalGroup<T>[] {
  const features = goals.filter((goal) => goal.kind === 'feature')
  const known = new Set(features.map((feature) => feature.id))
  const plans = goals.filter((goal) => goal.kind !== 'feature')
  const groups: GoalGroup<T>[] = features.map((feature) => ({
    feature,
    plans: plans.filter((plan) => plan.featureId === feature.id)
  }))
  const loose = plans.filter((plan) => !plan.featureId || !known.has(plan.featureId))
  return loose.length ? [...groups, { feature: null, plans: loose }] : groups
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
