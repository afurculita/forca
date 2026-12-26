// Forca fork: what waits on the user in one project: open decisions, open checks and plans waiting
// for approval. The sidebar Work section, the Tasks row count and the Now view all read this list
// (fleet/plans/tasks-redesign.md, "Now").
import { goalsOfProject, isDraftGoal, isFeature, type FleetGoal } from './goal-types'
import type { FleetTaskSummary } from './tracker-types'
import { byCreation, isOpenTask, workKind } from './work-kinds'

export type NeedsYouItem =
  | { kind: 'decision'; task: FleetTaskSummary }
  | { kind: 'check'; task: FleetTaskSummary }
  | { kind: 'plan'; goal: FleetGoal }

/** Questions and checks wait on the user; they are not work in progress. */
export const isForUser = (task: Pick<FleetTaskSummary, 'labels'>): boolean =>
  workKind(task) === 'decision' || workKind(task) === 'verify'

/**
 * Decisions first, then checks, oldest first; then draft plans of the project, oldest first.
 * `projectId` null keeps every goal given.
 */
export function needsYouItems(
  tasks: readonly FleetTaskSummary[],
  goals: readonly FleetGoal[],
  projectId: string | null
): NeedsYouItem[] {
  const open = tasks.filter((task) => isOpenTask(task) && isForUser(task)).sort(byCreation)
  const plans = goalsOfProject(goals, projectId)
    .filter((goal) => isDraftGoal(goal) && !goal.done && !isFeature(goal))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return [
    ...open
      .filter((task) => workKind(task) === 'decision')
      .map((task): NeedsYouItem => ({ kind: 'decision', task })),
    ...open
      .filter((task) => workKind(task) === 'verify')
      .map((task): NeedsYouItem => ({ kind: 'check', task })),
    ...plans.map((goal): NeedsYouItem => ({ kind: 'plan', goal }))
  ]
}

export function needsYouKey(item: NeedsYouItem): string {
  return item.kind === 'plan' ? `goal:${item.goal.id}` : `task:${item.task.ref.id}`
}
