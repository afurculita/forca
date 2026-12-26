// Forca fork: what the Tasks overview reads in one call (fleet/plans/task-projects.md, phase 3).
import type { FleetTaskSummary } from './tracker-types'
import type { FleetGoal } from './goal-types'

export type Progress = { done: number; total: number }

export type FleetOverview = {
  /** Every open Local task in every project, plus those done in the last 7 days. */
  tasks: FleetTaskSummary[]
  goals: FleetGoal[]
  /** Local projects (Orca repos) that hold tasks, by id. */
  projects: { id: string; label: string }[]
  /** Done of total over all tasks, old done ones too, by goal id and by project id. */
  progress: { goals: Record<string, Progress>; projects: Record<string, Progress> }
}

export const RECENT_DONE_DAYS = 7

/** A goal's or a project's page (phase 4). */
export type FleetScopeRef = { kind: 'goal' | 'project'; id: string }

export type FleetScope = {
  /** Every Local task in the goal or project, done ones too. */
  tasks: FleetTaskSummary[]
  goals: FleetGoal[]
  /** Local projects (Orca repos) that hold tasks, by id. */
  projects: { id: string; label: string }[]
}

/** A goal a chat worked on, for the chat's recap (fleet/plans/work-tracking.md, phase C). */
export type ChatGoalWork = {
  goal: FleetGoal
  /** Done of total over every task in the goal. */
  progress: Progress
  /** "2 of 4 phases · 1 follow-up · 1 decision". */
  line: string
  /**
   * The goal's task this chat works on now (fleet/plans/tasks-in-chat.md, phase 1). Missing from
   * hosts older than that.
   */
  current?: FleetTaskSummary | null
}

export type ChatTaskBarTask = {
  task: FleetTaskSummary
  phase: { n: number; of: number } | null
}

/** Goals whose tasks the chat made or changed, the most recently touched first. */
export type ChatWork = {
  goals: ChatGoalWork[]
  /** The task the chat works on now, in any goal or none (`chatCurrentTask`). */
  current?: FleetTaskSummary | null
  /**
   * What the chat's task bar shows (`chatLinkedTask`) and its place in its plan. Missing from
   * hosts older than the task bar.
   */
  bar?: ChatTaskBarTask | null
}
