// Forca fork: goals, blocked, waits-on and came-from for `orca fleet-tasks`
// (fleet/plans/task-projects.md, fleet/plans/work-tracking.md).
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getOptionalStringFlag,
  getOptionalStringFlagAllowingEmpty,
  getRepeatedStringFlag,
  getRequiredStringFlag
} from '../arguments/flags'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import type { TaskPatch } from '../../shared/fleet/trackers/tracker-types'
import {
  GOAL_COLORS,
  type FleetGoal,
  type FleetGoalInput,
  type GoalColor
} from '../../shared/fleet/trackers/goal-types'
import { resolveTaskArg } from './fleet-task-arg'
import { ORCA_AGENT_SESSION_ID_ENV } from '../../shared/agent-session/lifecycle/launch/agent-session-caller-env'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const isNone = (value: string) => same(value, 'none') || !value.trim()

export async function goalsOf(context: HandlerContext): Promise<FleetGoal[]> {
  return (await context.client.call<FleetGoal[]>('fleetTrackers.goals')).result
}

/** A goal by id, or by name when only one goal has it. */
async function findGoal(context: HandlerContext, value: string): Promise<FleetGoal> {
  const goals = await goalsOf(context)
  const byId = goals.find((goal) => goal.id === value.trim())
  const byName = goals.filter((goal) => same(goal.name, value))
  if (byId) {
    return byId
  }
  if (byName.length === 1) {
    return byName[0]
  }
  throw new RuntimeClientError(
    'invalid_argument',
    byName.length > 1
      ? `More than one goal is named "${value}". Use its id from \`orca fleet-tasks goals list\`.`
      : `No goal named "${value}". Create it with \`orca fleet-tasks goals create --name ...\`.`
  )
}

/**
 * The goal, blocked, waits-on and came-from parts of a task change, from the command's flags.
 * Keys like FOR-12 find their project; the old LOCAL-12 resolves in the task's own project.
 */
export async function planningPatchFromFlags(
  context: HandlerContext,
  sourceId: string
): Promise<TaskPatch> {
  const patch: TaskPatch = {}
  const goal = getOptionalStringFlagAllowingEmpty(context.flags, 'goal')
  if (goal !== undefined) {
    patch.goalId = isNone(goal) ? null : (await findGoal(context, goal)).id
  }
  const blocked = getOptionalStringFlagAllowingEmpty(context.flags, 'blocked')
  if (blocked !== undefined) {
    patch.blockedReason = isNone(blocked) ? null : blocked.trim()
  }
  const waits = getRepeatedStringFlag(context.flags, 'waits-on')
  if (waits.length) {
    patch.waitsOn = waits.some(isNone)
      ? []
      : await Promise.all(waits.map((link) => resolveTaskArg(context, link, 'waits-on', sourceId)))
  }
  const from = getOptionalStringFlagAllowingEmpty(context.flags, 'from')
  if (from !== undefined) {
    patch.cameFrom = isNone(from) ? null : await resolveTaskArg(context, from, 'from', sourceId)
  }
  return patch
}

function colorFlag(context: HandlerContext): GoalColor | null | undefined {
  const value = getOptionalStringFlagAllowingEmpty(context.flags, 'color')
  if (value === undefined || isNone(value)) {
    return value === undefined ? undefined : null
  }
  const color = GOAL_COLORS.find((known) => same(known, value))
  if (!color) {
    throw new RuntimeClientError('invalid_argument', `--color must be ${GOAL_COLORS.join(', ')}.`)
  }
  return color
}

function targetFlag(context: HandlerContext): string | null | undefined {
  const value = getOptionalStringFlagAllowingEmpty(context.flags, 'target')
  if (value === undefined || isNone(value)) {
    return value === undefined ? undefined : null
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new RuntimeClientError('invalid_argument', '--target must be YYYY-MM-DD or none.')
  }
  return value.trim()
}

function approvalText(goal: FleetGoal): string | null {
  if (goal.approval === 'approved') {
    return null
  }
  return goal.sentBack ? `sent back: ${goal.sentBack}` : 'draft'
}

function goalLine(goal: FleetGoal): string {
  return [
    goal.id,
    goal.name,
    goal.targetDate ? `target ${goal.targetDate}` : null,
    goal.done ? 'done' : approvalText(goal)
  ]
    .filter(Boolean)
    .join('\t')
}

async function saveGoal(context: HandlerContext, goal: FleetGoalInput): Promise<void> {
  const response = await context.client.call<FleetGoal>('fleetTrackers.saveGoal', { goal })
  printResult(response, context.json, goalLine)
}

export const FLEET_GOAL_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks goals list': async (context) => {
    const response = await context.client.call<FleetGoal[]>('fleetTrackers.goals')
    const all = context.flags.has('all')
    const goals = response.result.filter((goal) => all || !goal.done)
    printResult({ ...response, result: goals }, context.json, (list) =>
      list.length ? list.map(goalLine).join('\n') : 'No goals.'
    )
  },
  'fleet-tasks goals create': async (context) => {
    const target = targetFlag(context)
    const color = colorFlag(context)
    // A goal a chat plans waits for the user's approval (fleet/plans/work-in-forca.md, phase D).
    const planChat = process.env[ORCA_AGENT_SESSION_ID_ENV]?.trim() || null
    await saveGoal(context, {
      name: getRequiredStringFlag(context.flags, 'name'),
      approval: planChat || context.flags.has('draft') ? 'draft' : 'approved',
      planChat,
      ...(getOptionalStringFlag(context.flags, 'description') !== undefined
        ? { description: getOptionalStringFlag(context.flags, 'description') }
        : {}),
      ...(target !== undefined ? { targetDate: target } : {}),
      ...(color !== undefined ? { color } : {})
    })
  },
  'fleet-tasks goals update': async (context) => {
    const goal = await findGoal(context, getRequiredStringFlag(context.flags, 'goal'))
    if (context.flags.has('done') && context.flags.has('not-done')) {
      throw new RuntimeClientError('invalid_argument', 'Pass --done or --not-done, not both.')
    }
    if (context.flags.has('approve') && context.flags.has('draft')) {
      throw new RuntimeClientError('invalid_argument', 'Pass --approve or --draft, not both.')
    }
    const target = targetFlag(context)
    const color = colorFlag(context)
    const name = getOptionalStringFlag(context.flags, 'name')
    const description = getOptionalStringFlagAllowingEmpty(context.flags, 'description')
    const change: FleetGoalInput = {
      id: goal.id,
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(target !== undefined ? { targetDate: target } : {}),
      ...(color !== undefined ? { color } : {}),
      ...(context.flags.has('done') ? { done: true } : {}),
      ...(context.flags.has('not-done') ? { done: false } : {}),
      ...(context.flags.has('approve') ? { approval: 'approved' as const } : {}),
      // Back to draft clears the send-back note: the plan is ready to review again.
      ...(context.flags.has('draft') ? { approval: 'draft' as const, sentBack: null } : {})
    }
    if (Object.keys(change).length === 1) {
      throw new RuntimeClientError('invalid_argument', 'Nothing to change. Pass at least one flag.')
    }
    await saveGoal(context, change)
  }
}
