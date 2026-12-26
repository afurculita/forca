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
  GOAL_HORIZONS,
  GOAL_KINDS,
  goalsOfProject,
  groupByFeature,
  type FleetGoal,
  type FleetGoalInput,
  type GoalColor,
  type GoalHorizon,
  type GoalKind
} from '../../shared/fleet/trackers/goal-types'
import { projectOfCwd, resolveTaskArg } from './fleet-task-arg'
import { ORCA_AGENT_SESSION_ID_ENV } from '../../shared/agent-session/lifecycle/launch/agent-session-caller-env'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const isNone = (value: string) => same(value, 'none') || !value.trim()

export async function goalsOf(context: HandlerContext): Promise<FleetGoal[]> {
  return (await context.client.call<FleetGoal[]>('fleetTrackers.goals')).result
}

/**
 * A goal by id, or by name when only one goal has it. With a project, a name is looked up among
 * that project's goals (and those for every project) first, so two projects may share a name.
 */
export async function findGoal(
  context: HandlerContext,
  value: string,
  projectId: string | null = null
): Promise<FleetGoal> {
  const goals = await goalsOf(context)
  const byId = goals.find((goal) => goal.id === value.trim())
  const named = goals.filter((goal) => same(goal.name, value))
  const inProject = projectId === null ? [] : goalsOfProject(named, projectId)
  const byName = inProject.length ? inProject : named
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
    patch.goalId = isNone(goal) ? null : (await findGoal(context, goal, sourceId)).id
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

function kindFlag(context: HandlerContext): GoalKind | undefined {
  const value = getOptionalStringFlag(context.flags, 'kind')
  if (value === undefined) {
    return undefined
  }
  const kind = GOAL_KINDS.find((known) => same(known, value))
  if (!kind) {
    throw new RuntimeClientError('invalid_argument', `--kind must be ${GOAL_KINDS.join(' or ')}.`)
  }
  return kind
}

/** `--horizon now|next|later|auto`: auto (or none) goes back to the derived Roadmap column. */
function horizonFlag(context: HandlerContext): GoalHorizon | null | undefined {
  const value = getOptionalStringFlag(context.flags, 'horizon')
  if (value === undefined) {
    return undefined
  }
  if (same(value, 'auto') || isNone(value)) {
    return null
  }
  const horizon = GOAL_HORIZONS.find((known) => same(known, value))
  if (!horizon) {
    throw new RuntimeClientError(
      'invalid_argument',
      `--horizon must be ${GOAL_HORIZONS.join(', ')} or auto.`
    )
  }
  return horizon
}

function orderFlag(context: HandlerContext): number | null | undefined {
  const value = getOptionalStringFlagAllowingEmpty(context.flags, 'order')
  if (value === undefined || isNone(value)) {
    return value === undefined ? undefined : null
  }
  const order = Number(value.trim())
  if (!Number.isFinite(order)) {
    throw new RuntimeClientError('invalid_argument', '--order must be a number or none.')
  }
  return order
}

/** `--project <id|all>`; with neither, the project the command runs in (null outside one). */
function projectFlag(context: HandlerContext): string | null | undefined {
  const value = getOptionalStringFlag(context.flags, 'project')
  if (value !== undefined) {
    return same(value, 'all') ? null : value.trim()
  }
  return undefined
}

/** `--in <feature|none>`: the feature a plan builds, looked up in the plan's project. */
async function featureFlag(
  context: HandlerContext,
  projectId: string | null
): Promise<string | null | undefined> {
  const value = getOptionalStringFlagAllowingEmpty(context.flags, 'in')
  if (value === undefined || isNone(value)) {
    return value === undefined ? undefined : null
  }
  const feature = await findGoal(context, value, projectId)
  if (feature.kind !== 'feature') {
    throw new RuntimeClientError(
      'invalid_argument',
      `"${feature.name}" is a plan, not a feature. Make one with \`goals create --kind feature\`.`
    )
  }
  return feature.id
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
    goal.kind === 'feature' ? `${goal.name} (feature)` : goal.name,
    goal.targetDate ? `target ${goal.targetDate}` : null,
    goal.horizon ? `horizon ${goal.horizon}` : null,
    typeof goal.order === 'number' ? `order ${goal.order}` : null,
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
    const given = projectFlag(context)
    const project = given !== undefined ? given : await projectOfCwd(context)
    const kind = kindFlag(context)
    const goals = goalsOfProject(response.result, project).filter(
      (goal) => (all || !goal.done) && (kind === undefined || goal.kind === kind)
    )
    printResult({ ...response, result: goals }, context.json, (list) => {
      if (!list.length) {
        return 'No goals.'
      }
      // Plans sit under their feature, indented.
      return groupByFeature(list)
        .flatMap(({ feature, plans }) => [
          ...(feature ? [goalLine(feature)] : []),
          ...plans.map((plan) => (feature ? `  ${goalLine(plan)}` : goalLine(plan)))
        ])
        .join('\n')
    })
  },
  'fleet-tasks goals create': async (context) => {
    const target = targetFlag(context)
    const color = colorFlag(context)
    // A goal a chat plans waits for the user's approval (fleet/plans/work-in-forca.md, phase D).
    const planChat = process.env[ORCA_AGENT_SESSION_ID_ENV]?.trim() || null
    const kind = kindFlag(context) ?? 'plan'
    const given = projectFlag(context)
    const projectId = given !== undefined ? given : await projectOfCwd(context)
    const featureId = await featureFlag(context, projectId)
    await saveGoal(context, {
      name: getRequiredStringFlag(context.flags, 'name'),
      kind,
      projectId,
      ...(featureId !== undefined ? { featureId } : {}),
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
    const goal = await findGoal(
      context,
      getRequiredStringFlag(context.flags, 'goal'),
      await projectOfCwd(context)
    )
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
    const kind = kindFlag(context)
    const horizon = horizonFlag(context)
    const order = orderFlag(context)
    const projectId = projectFlag(context)
    const featureId = await featureFlag(
      context,
      projectId !== undefined ? projectId : goal.projectId
    )
    const change: FleetGoalInput = {
      id: goal.id,
      ...(kind !== undefined ? { kind } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(featureId !== undefined ? { featureId } : {}),
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(target !== undefined ? { targetDate: target } : {}),
      ...(color !== undefined ? { color } : {}),
      ...(horizon !== undefined ? { horizon } : {}),
      ...(order !== undefined ? { order } : {}),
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
