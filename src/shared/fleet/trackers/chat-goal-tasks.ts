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
