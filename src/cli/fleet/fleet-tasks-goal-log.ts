// Forca fork: `orca fleet-tasks goals log list|add`, dated notes on how a plan or feature went.
import type { CommandHandler } from '../dispatch/dispatch'
import { getRequiredStringFlag } from '../arguments/flags'
import { readCommandBody } from '../arguments/command-body-input'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import type { FleetGoal, GoalLogEntry } from '../../shared/fleet/trackers/goal-types'
import { findGoal } from './fleet-tasks-goals'
import { timeFlag } from './fleet-tasks-import'
import { projectOfCwd } from './fleet-task-arg'

const when = (entry: GoalLogEntry) => entry.createdAt.slice(0, 16).replace('T', ' ')

export function goalLogLines(log: readonly GoalLogEntry[]): string {
  if (!log.length) {
    return 'No notes in the log.'
  }
  return log
    .map((entry) => `${when(entry)}\t${entry.author}\n${entry.body.replace(/^/gm, '  ')}`)
    .join('\n')
}

export const FLEET_GOAL_LOG_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks goals log list': async (context) => {
    const goal = await findGoal(
      context,
      getRequiredStringFlag(context.flags, 'goal'),
      await projectOfCwd(context)
    )
    // The goals call's reply, so --json prints the usual envelope with just this log.
    const response = await context.client.call<FleetGoal[]>('fleetTrackers.goals')
    const log = response.result.find((g) => g.id === goal.id)?.log ?? goal.log
    printResult({ ...response, result: log }, context.json, goalLogLines)
  },
  'fleet-tasks goals log add': async (context) => {
    const goal = await findGoal(
      context,
      getRequiredStringFlag(context.flags, 'goal'),
      await projectOfCwd(context)
    )
    const body = await readCommandBody(context.flags, context.cwd, {
      required: true,
      maximumCharacters: 100_000,
      tooLargeCode: 'fleet_task_body_too_large',
      label: 'Log note'
    })
    if (!body?.trim()) {
      throw new RuntimeClientError('invalid_argument', 'The note cannot be blank.')
    }
    const at = timeFlag(context, 'at')
    const response = await context.client.call<GoalLogEntry>('fleetTrackers.addGoalLog', {
      id: goal.id,
      bodyMarkdown: body,
      ...(at ? { at } : {})
    })
    printResult(response, context.json, (entry) => `Added a note to ${goal.name} (${when(entry)})`)
  }
}
