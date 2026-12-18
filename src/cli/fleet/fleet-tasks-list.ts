// Forca fork: `orca fleet-tasks list` with its filters, and `next`, the next ready task in the
// chat's plan (fleet/plans/task-keys-features.md, phase 4).
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getOptionalPositiveIntegerFlag,
  getOptionalStringFlag,
  getOptionalStringFlagAllowingEmpty
} from '../arguments/flags'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import {
  fleetTaskUri,
  type FleetTaskSummary,
  type TaskPage,
  type TaskQuery,
  type TrackerAdapterId,
  type TrackerFields
} from '../../shared/fleet/trackers/tracker-types'
import { byCreation, workKind } from '../../shared/fleet/trackers/work-kinds'
import { formatFleetTaskPage } from './fleet-tasks-format'
import { findGoal } from './fleet-tasks-goals'
import { chatTask, sourceOrProject, trackerOrLocal } from './fleet-task-defaults'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

async function statusFilter(
  context: HandlerContext,
  adapter: TrackerAdapterId,
  sourceId: string,
  name: string
): Promise<string> {
  const { result } = await context.client.call<TrackerFields>('fleetTrackers.fields', {
    adapter,
    sourceId
  })
  const match = result.statuses.find((s) => s.id === name || same(s.label, name))
  if (!match) {
    const names = result.statuses.map((s) => s.label).join(', ')
    throw new RuntimeClientError('invalid_argument', `Unknown status "${name}". Use: ${names}.`)
  }
  return match.id
}

/** `--status`, `--goal` and `--label`; open tasks only unless --all or --status says otherwise. */
async function listQuery(
  context: HandlerContext,
  adapter: TrackerAdapterId,
  sourceId: string
): Promise<TaskQuery> {
  const text = getOptionalStringFlag(context.flags, 'text')?.trim()
  const status = getOptionalStringFlag(context.flags, 'status')?.trim()
  const goal = getOptionalStringFlagAllowingEmpty(context.flags, 'goal')
  const label = getOptionalStringFlag(context.flags, 'label')?.trim()
  if (goal !== undefined && adapter !== 'local') {
    throw new RuntimeClientError('invalid_argument', '--goal works on Local tasks only.')
  }
  const noGoal = goal !== undefined && (same(goal, 'none') || !goal.trim())
  return {
    sourceId,
    ...(text ? { text } : {}),
    ...(status
      ? { statusIds: [await statusFilter(context, adapter, sourceId, status)] }
      : context.flags.has('all')
        ? {}
        : { categories: ['todo', 'doing'] }),
    ...(goal === undefined
      ? {}
      : { goalId: noGoal ? null : (await findGoal(context, goal, sourceId)).id }),
    ...(label ? { label } : {}),
    limit: getOptionalPositiveIntegerFlag(context.flags, 'limit') ?? 50
  }
}

/** Not started, not waiting on anything, and work for an agent (not a question or a check). */
export function nextReadyTask(tasks: readonly FleetTaskSummary[]): FleetTaskSummary | null {
  const kind = (task: FleetTaskSummary) => workKind(task)
  return (
    tasks
      .filter(
        (task) =>
          task.status?.category === 'todo' &&
          !task.planning?.blocked &&
          kind(task) !== 'decision' &&
          kind(task) !== 'verify'
      )
      .sort(byCreation)[0] ?? null
  )
}

export const FLEET_TASK_LIST_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks list': async (context) => {
    const adapter = trackerOrLocal(context)
    const sourceId = await sourceOrProject(context, adapter)
    const response = await context.client.call<TaskPage>('fleetTrackers.search', {
      adapter,
      query: await listQuery(context, adapter, sourceId)
    })
    printResult(response, context.json, formatFleetTaskPage)
  },
  'fleet-tasks next': async (context) => {
    const sourceId = await sourceOrProject(context, 'local')
    const own = await chatTask(context)
    const goalId = own?.ref.sourceId === sourceId ? own.goalId : null
    const response = await context.client.call<TaskPage>('fleetTrackers.search', {
      adapter: 'local',
      query: { sourceId, categories: ['todo'], limit: 200, ...(goalId ? { goalId } : {}) }
    })
    const next = nextReadyTask(response.result.tasks)
    printResult({ ...response, result: next }, context.json, (task) =>
      task
        ? `${task.key} ${task.title}\nTask: ${fleetTaskUri(task.ref)}`
        : goalId
          ? 'Nothing is ready in this plan: every open task waits on another or on the person.'
          : 'Nothing is ready in this project.'
    )
  }
}
