// Forca fork: handlers for `orca fleet-tasks ...`, calling the `fleetTrackers.*` runtime methods.
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getOptionalPositiveIntegerFlag,
  getOptionalStringFlag,
  getOptionalStringFlagAllowingEmpty,
  getRequiredStringFlag
} from '../arguments/flags'
import { readCommandBody } from '../arguments/command-body-input'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import type {
  FleetTask,
  FleetTaskRef,
  TaskComment,
  TaskPage,
  TaskPatch,
  TrackerAdapterId,
  TrackerFields,
  TrackerSource,
  TrackerStatus
} from '../../shared/fleet/trackers/tracker-types'
import {
  formatFleetComments,
  formatFleetTaskCommits,
  formatFleetSources,
  formatFleetTask,
  formatFleetTaskPage,
  formatFleetTrackers
} from './fleet-tasks-format'
import type { TaskCommits } from '../../shared/fleet/trackers/task-commits'
import { ORCA_AGENT_SESSION_ID_ENV } from '../../shared/agent-session/lifecycle/launch/agent-session-caller-env'
import { FLEET_GOAL_HANDLERS, goalsOf, planningPatchFromFlags } from './fleet-tasks-goals'
import { resolveTaskArg } from './fleet-task-arg'
import { statusForEvent } from '../../shared/fleet/trackers/fleet-auto-status'
import { handoffComment } from '../../shared/fleet/trackers/phase-start'
import { FLEET_TASK_IMPORT_HANDLERS, timeFlag, trackerFlag } from './fleet-tasks-import'
import { FLEET_TASK_STORE_HANDLERS } from './fleet-tasks-store'

function taskRef(context: HandlerContext): Promise<FleetTaskRef> {
  return resolveTaskArg(context, getRequiredStringFlag(context.flags, 'task'), 'task')
}

async function readBody(context: HandlerContext, required: boolean): Promise<string | undefined> {
  const body = await readCommandBody(context.flags, context.cwd, {
    required,
    maximumCharacters: 100_000,
    tooLargeCode: 'fleet_task_body_too_large',
    label: 'Task body'
  })
  if (required && !body?.trim()) {
    throw new RuntimeClientError('invalid_argument', 'The body cannot be blank.')
  }
  return body
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const isNone = (value: string) => same(value, 'none') || !value.trim()

/** Turns names into the tracker's ids; fields are loaded only when a flag needs them. */
async function patchFromFlags(
  context: HandlerContext,
  adapter: TrackerAdapterId,
  sourceId: string
): Promise<TaskPatch> {
  const flag = (name: string) => getOptionalStringFlagAllowingEmpty(context.flags, name)
  const patch: TaskPatch = {}
  const title = getOptionalStringFlag(context.flags, 'title')
  if (title !== undefined) {
    patch.title = title
  }
  const body = await readBody(context, false)
  if (body !== undefined) {
    patch.descriptionMarkdown = body
  }
  const status = flag('status')
  const assignee = flag('assignee')
  const priority = flag('priority')
  let fields: TrackerFields | null = null
  if (status !== undefined || assignee !== undefined || priority !== undefined) {
    const response = await context.client.call<TrackerFields>('fleetTrackers.fields', {
      adapter,
      sourceId
    })
    fields = response.result
  }
  if (status !== undefined && fields) {
    const match = fields.statuses.find((s) => s.id === status || same(s.label, status))
    if (!match) {
      const names = fields.statuses.map((s) => s.label).join(', ')
      throw new RuntimeClientError('invalid_argument', `Unknown status "${status}". Use: ${names}.`)
    }
    patch.statusId = match.id
  }
  if (assignee !== undefined && fields) {
    const match = fields.people.find((p) => p.id === assignee || same(p.name, assignee))
    if (isNone(assignee)) {
      patch.assigneeId = null
    } else if (match) {
      patch.assigneeId = match.id
    } else if (adapter === 'local') {
      // Local tasks take any name as the assignee.
      patch.assigneeId = assignee.trim()
    } else {
      throw new RuntimeClientError('invalid_argument', `Nobody named "${assignee}" was found.`)
    }
  }
  if (priority !== undefined && fields) {
    const match = fields.priorities.find((p) => same(p, priority))
    if (isNone(priority)) {
      patch.priority = null
    } else if (match) {
      patch.priority = match
    } else {
      const names = fields.priorities.join(', ') || 'none (this tracker has no priority)'
      throw new RuntimeClientError('invalid_argument', `Unknown priority. Use: ${names}.`)
    }
  }
  const due = flag('due')
  if (due !== undefined) {
    if (!isNone(due) && !/^\d{4}-\d{2}-\d{2}$/.test(due.trim())) {
      throw new RuntimeClientError('invalid_argument', '--due must be YYYY-MM-DD or none.')
    }
    patch.due = isNone(due) ? null : due.trim()
  }
  const labels = flag('labels')
  if (labels !== undefined) {
    patch.labels = labels
      .split(',')
      .map((label) => label.trim())
      .filter(Boolean)
  }
  const doneAt = timeFlag(context, 'done-at', true)
  if (doneAt !== undefined) {
    patch.doneAt = doneAt
  }
  return { ...patch, ...(await planningPatchFromFlags(context, sourceId)) }
}

/**
 * The Orca chat running this command, so a Local task remembers the chats that worked on it and
 * the chat's recap can show their goal (fleet/plans/work-tracking.md, phase C).
 */
function chatOf(adapter: string): Pick<TaskPatch, 'chatId'> {
  const chatId = process.env[ORCA_AGENT_SESSION_ID_ENV]?.trim()
  return adapter === 'local' && chatId ? { chatId } : {}
}

/** Prints a task with its goal's name, which the task itself holds only as an id. */
async function printTask(
  context: HandlerContext,
  response: Parameters<typeof printResult<FleetTask>>[0]
): Promise<void> {
  const goals = response.result.planning?.goalId && !context.json ? await goalsOf(context) : []
  printResult(response, context.json, (task) => formatFleetTask(task, goals))
}

export const FLEET_TASKS_HANDLERS: Record<string, CommandHandler> = {
  ...FLEET_GOAL_HANDLERS,
  ...FLEET_TASK_IMPORT_HANDLERS,
  ...FLEET_TASK_STORE_HANDLERS,
  'fleet-tasks trackers': async (context) => {
    const response = await context.client.call<TrackerStatus[]>('fleetTrackers.status')
    printResult(response, context.json, formatFleetTrackers)
  },
  'fleet-tasks sources': async (context) => {
    const response = await context.client.call<TrackerSource[]>('fleetTrackers.sources', {
      adapter: trackerFlag(context)
    })
    printResult(response, context.json, formatFleetSources)
  },
  'fleet-tasks list': async (context) => {
    const text = getOptionalStringFlag(context.flags, 'text')?.trim()
    const response = await context.client.call<TaskPage>('fleetTrackers.search', {
      adapter: trackerFlag(context),
      query: {
        sourceId: getRequiredStringFlag(context.flags, 'source'),
        ...(text ? { text } : {}),
        ...(context.flags.has('all') ? {} : { categories: ['todo', 'doing'] }),
        limit: getOptionalPositiveIntegerFlag(context.flags, 'limit') ?? 50
      }
    })
    printResult(response, context.json, formatFleetTaskPage)
  },
  'fleet-tasks show': async (context) => {
    const response = await context.client.call<FleetTask>('fleetTrackers.get', {
      ref: await taskRef(context)
    })
    await printTask(context, response)
  },
  'fleet-tasks create': async (context) => {
    const adapter = trackerFlag(context)
    const sourceId = getRequiredStringFlag(context.flags, 'source')
    const title = getRequiredStringFlag(context.flags, 'title')
    const patch = await patchFromFlags(context, adapter, sourceId)
    const createdAt = timeFlag(context, 'created')
    const response = await context.client.call<FleetTask>('fleetTrackers.create', {
      adapter,
      task: { ...patch, ...chatOf(adapter), sourceId, title, ...(createdAt ? { createdAt } : {}) }
    })
    await printTask(context, response)
  },
  'fleet-tasks update': async (context) => {
    const ref = await taskRef(context)
    const patch = await patchFromFlags(context, ref.adapter, ref.sourceId)
    if (!Object.keys(patch).length) {
      throw new RuntimeClientError('invalid_argument', 'Nothing to change. Pass at least one flag.')
    }
    const response = await context.client.call<FleetTask>('fleetTrackers.update', {
      ref,
      patch: { ...patch, ...chatOf(ref.adapter) }
    })
    await printTask(context, response)
  },
  'fleet-tasks comment list': async (context) => {
    const response = await context.client.call<TaskComment[]>('fleetTrackers.comments', {
      ref: await taskRef(context)
    })
    printResult(response, context.json, formatFleetComments)
  },
  'fleet-tasks comment add': async (context) => {
    const ref = await taskRef(context)
    const bodyMarkdown = await readBody(context, true)
    const at = timeFlag(context, 'at')
    const response = await context.client.call<TaskComment>('fleetTrackers.addComment', {
      ref,
      bodyMarkdown,
      ...(at ? { at } : {})
    })
    printResult(response, context.json, (comment) => `Added comment ${comment.id}`)
  },
  // Done plus the note the next phase's chat reads (fleet/plans/work-in-forca.md, phase D).
  'fleet-tasks finish': async (context) => {
    const ref = await taskRef(context)
    const note = getRequiredStringFlag(context.flags, 'handoff').trim()
    if (!note) {
      throw new RuntimeClientError('invalid_argument', 'The handoff note cannot be blank.')
    }
    const fields = await context.client.call<TrackerFields>('fleetTrackers.fields', {
      adapter: ref.adapter,
      sourceId: ref.sourceId
    })
    const done = statusForEvent('done', fields.result.statuses)
    if (!done) {
      throw new RuntimeClientError('invalid_argument', 'This tracker has no done status.')
    }
    await context.client.call<TaskComment>('fleetTrackers.addComment', {
      ref,
      bodyMarkdown: handoffComment(note)
    })
    const response = await context.client.call<FleetTask>('fleetTrackers.update', {
      ref,
      patch: { statusId: done.id, ...chatOf(ref.adapter) }
    })
    await printTask(context, response)
  },
  'fleet-tasks commits': async (context) => {
    const response = await context.client.call<TaskCommits>('fleetTrackers.commits', {
      ref: await taskRef(context)
    })
    printResult(response, context.json, formatFleetTaskCommits)
  },
  'fleet-tasks summarize': async (context) => {
    const response = await context.client.call<{ summary: string; agentLabel?: string }>(
      'fleetTrackers.summarize',
      { ref: await taskRef(context) },
      { timeoutMs: 120_000 }
    )
    printResult(response, context.json, (result) => result.summary)
  }
}
