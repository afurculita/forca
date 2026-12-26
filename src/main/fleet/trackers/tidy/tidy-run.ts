// Forca fork: one tidy pass over the Local tasks: finished plans close, and tasks left In progress
// by chats that have ended go back to To do. Each change leaves a receipt with Undo
// (fleet/plans/task-keys-features.md, phase 5).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  finishedPlans,
  staleTasks,
  type TidyReceipt
} from '../../../../shared/fleet/trackers/tidy-types'
import { trackerAdapter } from '../tracker-service'
import { SYSTEM } from '../../../../shared/fleet/trackers/task-history'
import { saveGoal } from '../goals/goal-store'
import { fleetGoals, localProjects } from '../overview/fleet-overview'
import { addReceipt, changeTidyState, readTidyState } from './tidy-store'

export const STALE_COMMENT =
  'Moved back to To do: the chats working on it have ended, and nothing changed for a day. Start it again when you pick it up.'

export type TidyResult = { plansClosed: number; tasksReset: number }

/** Runs both checks; `isChatLive` says whether a chat (by its session id) is still open. */
export async function runTidy(
  listRepos: () => Repo[],
  isChatLive: (chatId: string) => boolean,
  now = Date.now()
): Promise<TidyResult> {
  const projects = await localProjects(listRepos)
  const tasks = projects.flatMap((project) => project.tasks)
  const { keepOpen } = await readTidyState()
  const plans = finishedPlans(await fleetGoals(listRepos), tasks, new Set(keepOpen))
  for (const plan of plans) {
    await saveGoal(listRepos, { id: plan.id, done: true })
  }
  if (plans.length) {
    await addReceipt({
      kind: 'plans-closed',
      plans: plans.map((plan) => ({ id: plan.id, name: plan.name }))
    })
  }

  const local = await trackerAdapter('local', listRepos)
  let tasksReset = 0
  for (const task of staleTasks(tasks, now, isChatLive)) {
    const fields = await local.fields?.(task.ref.sourceId)
    const todo = fields?.statuses.find((status) => status.category === 'todo')
    if (!todo || !task.status || !local.update) {
      continue
    }
    await local.update(task.ref.sourceId, task.ref.id, { statusId: todo.id, actor: SYSTEM })
    await local.addComment?.(task.ref.sourceId, task.ref.id, STALE_COMMENT, { actor: SYSTEM })
    await addReceipt({
      kind: 'task-reset',
      task: { ref: task.ref, key: task.key, title: task.title },
      fromStatusId: task.status.id
    })
    tasksReset++
  }
  return { plansClosed: plans.length, tasksReset }
}

/** Puts back what a receipt changed. A reopened plan is not closed again by itself. */
export async function undoTidy(listRepos: () => Repo[], id: string): Promise<TidyReceipt> {
  const receipt = (await readTidyState()).receipts.find((entry) => entry.id === id)
  if (!receipt) {
    throw new Error('That change is too old to undo.')
  }
  if (receipt.undone) {
    return receipt
  }
  if (receipt.kind === 'plans-closed') {
    for (const plan of receipt.plans) {
      await saveGoal(listRepos, { id: plan.id, done: false }).catch(() => undefined)
    }
  } else {
    const local = await trackerAdapter('local', listRepos)
    await local.update?.(receipt.task.ref.sourceId, receipt.task.ref.id, {
      statusId: receipt.fromStatusId
    })
  }
  return changeTidyState((state) => {
    const reopened = receipt.kind === 'plans-closed' ? receipt.plans.map((plan) => plan.id) : []
    const done = { ...receipt, undone: true }
    return {
      state: {
        keepOpen: [...new Set([...state.keepOpen, ...reopened])],
        receipts: state.receipts.map((entry) => (entry.id === id ? done : entry))
      },
      result: done
    }
  })
}
