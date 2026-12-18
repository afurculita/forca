// Forca fork: Tasks tidies itself: finished plans close, stale tasks go back to To do. Each change
// leaves a receipt the person can undo (fleet/plans/task-keys-features.md, phase 5).
import type { FleetGoal } from './goal-types'
import type { FleetTaskRef, FleetTaskSummary } from './tracker-types'

/** A task in progress with no change for this long, whose chats have all ended, goes back. */
export const STALE_AFTER_MS = 24 * 60 * 60 * 1000

type ReceiptBase = { id: string; at: string; shown: boolean; undone: boolean }

export type TidyReceipt =
  | (ReceiptBase & { kind: 'plans-closed'; plans: { id: string; name: string }[] })
  | (ReceiptBase & {
      kind: 'task-reset'
      task: { ref: FleetTaskRef; key: string; title: string }
      /** The status to put back on Undo. */
      fromStatusId: string
    })

/** Open plans whose tasks are all closed. Features stay: they are lasting parts of a project. */
export function finishedPlans(
  goals: readonly FleetGoal[],
  tasks: readonly Pick<FleetTaskSummary, 'status' | 'planning'>[],
  keepOpen: ReadonlySet<string>
): FleetGoal[] {
  const open = new Set<string>()
  const any = new Set<string>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId) {
      any.add(goalId)
      if (task.status?.category !== 'done') {
        open.add(goalId)
      }
    }
  }
  return goals.filter(
    (goal) =>
      goal.kind === 'plan' &&
      goal.approval === 'approved' &&
      !goal.done &&
      !keepOpen.has(goal.id) &&
      any.has(goal.id) &&
      !open.has(goal.id)
  )
}

/**
 * In progress, worked on by chats that have all ended, and untouched for a day. A task no chat
 * has touched was set by a person, so it stays.
 */
export function staleTasks<T extends Pick<FleetTaskSummary, 'status' | 'planning' | 'updatedAt'>>(
  tasks: readonly T[],
  now: number,
  isChatLive: (chatId: string) => boolean
): T[] {
  return tasks.filter((task) => {
    const chats = task.planning?.chats ?? []
    const changed = Date.parse(task.updatedAt ?? '')
    return (
      task.status?.category === 'doing' &&
      chats.length > 0 &&
      Number.isFinite(changed) &&
      now - changed >= STALE_AFTER_MS &&
      !chats.some(isChatLive)
    )
  })
}
