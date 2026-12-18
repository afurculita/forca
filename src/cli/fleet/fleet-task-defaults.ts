// Forca fork: what `orca fleet-tasks` assumes when a flag is left out: the chat's task, the Local
// tracker and the project the command runs in (fleet/plans/task-keys-features.md, phase 4).
import type { HandlerContext } from '../dispatch/dispatch'
import { getOptionalStringFlag } from '../arguments/flags'
import { RuntimeClientError } from '../runtime/connection/types'
import { ORCA_AGENT_SESSION_ID_ENV } from '../../shared/agent-session/lifecycle/launch/agent-session-caller-env'
import type { ChatWork } from '../../shared/fleet/trackers/overview-types'
import type {
  FleetTask,
  FleetTaskRef,
  TaskPatch,
  TrackerAdapterId
} from '../../shared/fleet/trackers/tracker-types'
import { projectOfCwd, resolveTaskArg } from './fleet-task-arg'
import { trackerFlag } from './fleet-tasks-import'

/** Names a task for every command in a shell; wins over the chat's task in progress. */
export const ORCA_TASK_ENV = 'ORCA_TASK'

export type ChatTask = { ref: FleetTaskRef; key: string; goalId: string | null }

const chatId = (): string | null => process.env[ORCA_AGENT_SESSION_ID_ENV]?.trim() || null

/**
 * The Orca chat running this command, so a Local task remembers the chats that worked on it and
 * the chat's recap can show their goal (fleet/plans/work-tracking.md, phase C).
 */
export function chatOf(adapter: string): Pick<TaskPatch, 'chatId'> {
  const id = chatId()
  return adapter === 'local' && id ? { chatId: id } : {}
}

async function findChatTask(context: HandlerContext): Promise<ChatTask | null> {
  const named = process.env[ORCA_TASK_ENV]?.trim()
  if (named) {
    const ref = await resolveTaskArg(context, named, ORCA_TASK_ENV)
    const { result } = await context.client.call<FleetTask>('fleetTrackers.get', { ref })
    return { ref, key: result.key, goalId: result.planning?.goalId ?? null }
  }
  const id = chatId()
  if (!id || context.client.isRemote) {
    return null
  }
  const { result } = await context.client.call<ChatWork>('fleetTrackers.chatWork', { chatId: id })
  const current = result.current
  return current
    ? { ref: current.ref, key: current.key, goalId: current.planning?.goalId ?? null }
    : null
}

const found = new WeakMap<HandlerContext, Promise<ChatTask | null>>()

/**
 * The task this chat works on: `ORCA_TASK` when set, else the task in progress that the chat
 * started or last moved (the one its goal line shows). Null outside a chat or with none.
 */
export function chatTask(context: HandlerContext): Promise<ChatTask | null> {
  let task = found.get(context)
  if (!task) {
    task = findChatTask(context)
    found.set(context, task)
  }
  return task
}

/** `--task`, or else the chat's task; says on stderr which task it took. */
export async function taskOrChatTask(context: HandlerContext): Promise<FleetTaskRef> {
  const given = getOptionalStringFlag(context.flags, 'task')
  if (given !== undefined) {
    return resolveTaskArg(context, given, 'task')
  }
  const own = await chatTask(context)
  if (!own) {
    throw new RuntimeClientError(
      'invalid_argument',
      'Name the task, like FOR-12. This chat has no task in progress to use instead.'
    )
  }
  console.error(`${own.key}: this chat's task`)
  return own.ref
}

/** `--tracker`, Local when left out. */
export function trackerOrLocal(context: HandlerContext): TrackerAdapterId {
  return context.flags.has('tracker') ? trackerFlag(context) : 'local'
}

/** `--source`; for Local, the project the command runs in, else the chat task's project. */
export async function sourceOrProject(
  context: HandlerContext,
  adapter: TrackerAdapterId
): Promise<string> {
  const given = getOptionalStringFlag(context.flags, 'source')?.trim()
  if (given) {
    return given
  }
  if (adapter === 'local') {
    const own = await chatTask(context)
    const project =
      (await projectOfCwd(context)) ?? (own?.ref.adapter === 'local' ? own.ref.sourceId : null)
    if (project) {
      return project
    }
  }
  throw new RuntimeClientError(
    'invalid_argument',
    adapter === 'local'
      ? 'Pass --source <projectId> or run inside the project. See `orca fleet-tasks sources --tracker local`.'
      : 'Missing required --source.'
  )
}

/** A new Local task in the chat task's project comes from it and joins its goal, unless told. */
export async function chatTaskDefaults(
  context: HandlerContext,
  adapter: TrackerAdapterId,
  sourceId: string
): Promise<Pick<TaskPatch, 'cameFrom' | 'goalId'>> {
  const own = adapter === 'local' ? await chatTask(context) : null
  if (!own || own.ref.adapter !== 'local' || own.ref.sourceId !== sourceId) {
    return {}
  }
  return {
    ...(context.flags.has('from') ? {} : { cameFrom: own.ref }),
    ...(context.flags.has('goal') || !own.goalId ? {} : { goalId: own.goalId })
  }
}
