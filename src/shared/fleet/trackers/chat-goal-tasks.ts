// Forca fork: what a chat's goal line shows: the task the chat works on now, and the goal's tasks
// grouped for the list that opens in place (fleet/plans/tasks-in-chat.md, phase 1).
import type { FleetTaskSummary } from './tracker-types'
import { byCreation, isOpenTask, workKind } from './work-kinds'

/** Questions and checks wait on the user; the agent is not working on them. */
const isForUser = (task: Pick<FleetTaskSummary, 'labels'>): boolean =>
  workKind(task) === 'decision' || workKind(task) === 'verify'

/** The task the chat works on now: in progress and linked to the chat, the latest changed first. */
export function chatCurrentTask(
  tasks: readonly FleetTaskSummary[],
  chatId: string
): FleetTaskSummary | null {
  return (
    tasks
      .filter(
        (task) =>
          task.status?.category === 'doing' &&
          !isForUser(task) &&
          (task.planning?.chats ?? []).includes(chatId)
      )
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))[0] ?? null
  )
}

const rank = (task: FleetTaskSummary): number =>
  task.status?.category === 'doing' ? 0 : task.status?.category === 'done' ? 2 : 1

/**
 * The task a chat's task bar shows (fleet/plans/tasks-redesign.md, In a chat): of the tasks linked
 * to the chat, never a decision or check, the one in progress first, then open ones, then done
 * ones, the latest changed first in each.
 */
export function chatLinkedTask(
  tasks: readonly FleetTaskSummary[],
  chatId: string
): FleetTaskSummary | null {
  return (
    tasks
      .filter((task) => !isForUser(task) && (task.planning?.chats ?? []).includes(chatId))
      .sort(
        (a, b) => rank(a) - rank(b) || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
      )[0] ?? null
  )
}

/** "Phase n of m" for a phase in its plan, oldest phase first; null for any other task. */
export function phasePlace(
  task: FleetTaskSummary,
  tasks: readonly FleetTaskSummary[]
): { n: number; of: number } | null {
  const goalId = task.planning?.goalId
  if (!goalId || workKind(task) !== 'phase') {
    return null
  }
  const phases = tasks
    .filter((other) => other.planning?.goalId === goalId && workKind(other) === 'phase')
    .sort(byCreation)
  const at = phases.findIndex((other) => other.key === task.key)
  return at === -1 ? null : { n: at + 1, of: phases.length }
}

export type ChatGoalGroups = {
  /** Every phase, oldest first, done ones included. */
  phases: FleetTaskSummary[]
  /** Open decisions first, then open checks. */
  needsYou: FleetTaskSummary[]
  /** Open follow-ups and plain tasks, oldest first. */
  other: FleetTaskSummary[]
  /** Done tasks that are not phases; the list only counts them. */
  doneOther: number
}

export function chatGoalGroups(tasks: readonly FleetTaskSummary[]): ChatGoalGroups {
  const sorted = [...tasks].sort(byCreation)
  const phases = sorted.filter((task) => workKind(task) === 'phase')
  const rest = sorted.filter((task) => workKind(task) !== 'phase')
  const decisionFirst = (task: FleetTaskSummary) => (workKind(task) === 'decision' ? 0 : 1)
  return {
    phases,
    needsYou: rest
      .filter((task) => isOpenTask(task) && isForUser(task))
      .sort((a, b) => decisionFirst(a) - decisionFirst(b)),
    other: rest.filter((task) => isOpenTask(task) && !isForUser(task)),
    doneOther: rest.filter((task) => !isOpenTask(task)).length
  }
}
