// Forca fork: a Verify task's result lands on the task, as a comment and in its history, and
// closes it (fleet/plans/tasks-redesign.md, Data changes 2).
import {
  checkResultComment,
  type CheckOutcome,
  type TaskActor,
  type TaskEvent
} from '../../../../shared/fleet/trackers/task-history'
import { checkOf } from '../../../../shared/fleet/trackers/task-structured'
import { TrackerUserError } from '../tracker-adapter'
import { addLocalComment, applyLocalPatch } from './local-task-patch'
import { patchEvents, withEvents } from './local-task-history'
import type { LocalTask } from './local-task-model'

export function checkedTask(
  before: LocalTask,
  result: { outcome: CheckOutcome; note?: string },
  actor: TaskActor,
  now: string,
  names: { self: string; key: string; author: string }
): LocalTask {
  const steps = checkOf(before)?.steps
  if (!steps) {
    throw new TrackerUserError(`${names.key} is not a Verify task.`)
  }
  const note = result.note?.trim()
  const outcome = { outcome: result.outcome, ...(note ? { note } : {}) }
  const checked = { ...before, check: { steps, result: { ...outcome, at: now, actor } } }
  const { task: commented } = addLocalComment(
    checked,
    { body: checkResultComment(result.outcome, note), author: names.author, actor },
    now
  )
  const patch = { statusId: 'done', actor }
  const after = applyLocalPatch(commented, patch, now, names.self)
  const events: TaskEvent[] = [
    { at: now, actor, kind: 'check-result', ...outcome },
    ...patchEvents(before, after, patch, actor, now)
  ]
  return withEvents(after, events, before)
}
