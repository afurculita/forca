// Forca fork: short verbs that set a task's title and label for the agent: `ask` makes a Decide
// task, `check` a Verify task, `follow` a follow-up (fleet/plans/task-keys-features.md, phase 4).
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getOptionalPositiveIntegerFlag,
  getOptionalStringFlag,
  getRepeatedStringFlag,
  getRequiredStringFlag
} from '../arguments/flags'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import {
  fleetTaskUri,
  type FleetTask,
  type TaskPatch
} from '../../shared/fleet/trackers/tracker-types'
import { checkSteps } from '../../shared/fleet/trackers/task-history'
import { planningPatchFromFlags } from './fleet-tasks-goals'
import {
  chatOf,
  chatTaskDefaults,
  cliActor,
  sourceOrProject,
  taskOrChatTask
} from './fleet-task-defaults'

/** `Decide: …` stays as written; a bare question gets the prefix. */
export function titled(prefix: string, text: string): string {
  const trimmed = text.trim()
  if (!trimmed) {
    throw new RuntimeClientError('invalid_argument', 'The title cannot be blank.')
  }
  return trimmed.toLowerCase().startsWith(`${prefix.toLowerCase()}:`)
    ? trimmed
    : `${prefix}: ${trimmed}`
}

/** The options as `(1) … (2) …` lines and `Recommendation: (n)`, which the app shows as buttons. */
export function decisionBody(options: string[], recommend: number | undefined, extra = ''): string {
  if (recommend !== undefined && (recommend < 1 || recommend > options.length)) {
    throw new RuntimeClientError(
      'invalid_argument',
      options.length
        ? `--recommend must be a number from 1 to ${options.length}.`
        : '--recommend needs --option.'
    )
  }
  return [
    extra.trim(),
    options.map((option, index) => `(${index + 1}) ${option.trim()}`).join('\n'),
    recommend ? `Recommendation: (${recommend})` : ''
  ]
    .filter(Boolean)
    .join('\n\n')
}

async function createKind(
  context: HandlerContext,
  task: { title: string; label: string; body: string } & Pick<TaskPatch, 'decision' | 'check'>
): Promise<void> {
  const sourceId = await sourceOrProject(context, 'local')
  const planning = await planningPatchFromFlags(context, sourceId)
  const response = await context.client.call<FleetTask>('fleetTrackers.create', {
    adapter: 'local',
    task: {
      ...(await chatTaskDefaults(context, 'local', sourceId)),
      ...planning,
      ...chatOf('local'),
      ...cliActor(),
      sourceId,
      title: task.title,
      labels: [task.label],
      ...(task.body ? { descriptionMarkdown: task.body } : {}),
      ...(task.decision ? { decision: task.decision } : {}),
      ...(task.check ? { check: task.check } : {})
    }
  })
  printResult(
    response,
    context.json,
    (made) => `${made.key} ${made.title}\n${fleetTaskUri(made.ref)}`
  )
}

const extraBody = (context: HandlerContext) => getOptionalStringFlag(context.flags, 'body') ?? ''

export const FLEET_TASK_VERB_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks ask': async (context) => {
    const options = getRepeatedStringFlag(context.flags, 'option').filter((o) => o.trim())
    const recommend = getOptionalPositiveIntegerFlag(context.flags, 'recommend')
    await createKind(context, {
      title: titled('Decide', getRequiredStringFlag(context.flags, 'question')),
      label: 'decision',
      body: decisionBody(options, recommend, extraBody(context)),
      decision: {
        options: options.map((option) => option.trim()),
        ...(recommend ? { recommended: recommend - 1 } : {})
      }
    })
  },
  'fleet-tasks check': async (context) => {
    const steps = getOptionalStringFlag(context.flags, 'steps')?.trim() ?? ''
    await createKind(context, {
      title: titled('Verify', getRequiredStringFlag(context.flags, 'what')),
      label: 'verify',
      body: [extraBody(context).trim(), steps].filter(Boolean).join('\n\n'),
      check: { steps: checkSteps(steps) }
    })
  },
  // The person's answer to a Verify task; it closes the task like an answer closes a Decide task.
  'fleet-tasks check-result': async (context) => {
    const passed = context.flags.has('passed')
    if (passed === context.flags.has('failed')) {
      throw new RuntimeClientError('invalid_argument', 'Pass one of --passed or --failed.')
    }
    const ref = await taskOrChatTask(context)
    const note = getOptionalStringFlag(context.flags, 'note')?.trim()
    const response = await context.client.call<FleetTask>('fleetTrackers.checkResult', {
      ref,
      outcome: passed ? 'passed' : 'failed',
      ...(note ? { note } : {}),
      ...cliActor()
    })
    printResult(
      response,
      context.json,
      (task) => `${task.key} ${passed ? 'passed' : 'failed'}: ${task.title}`
    )
  },
  'fleet-tasks follow': async (context) => {
    await createKind(context, {
      title: getRequiredStringFlag(context.flags, 'title').trim(),
      label: 'follow-up',
      body: extraBody(context).trim()
    })
  }
}
