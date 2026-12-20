// Forca fork: `orca fleet-tasks delete` and `import`, and the time flags (--created, --done-at,
// --at) for moving a project's history into Local tasks (fleet/plans/task-trackers.md).
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getOptionalStringFlagAllowingEmpty,
  getRepeatedStringFlag,
  getRequiredStringFlag
} from '../arguments/flags'
import { readTextOrFileFlag } from '../arguments/command-body-input'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'
import { MAX_LOCAL_RUNTIME_RPC_MESSAGE_BYTES } from '../../shared/remote-runtime/rpc/local-runtime-rpc-limits'
import { jsonRecord } from '../../shared/fleet/trackers/json-record'
import { parseTaskTime } from '../../shared/fleet/trackers/task-time'
import {
  isTrackerAdapterId,
  type TaskImportResult,
  type TrackerAdapterId
} from '../../shared/fleet/trackers/tracker-types'
import { resolveTaskArg } from './fleet-task-arg'

const TIME_HINT = 'a day like 2025-03-14 or a time like 2025-03-14T09:30:00Z'

/** A time flag as a full ISO time; undefined when absent, null for "none" when allowed. */
export function timeFlag(context: HandlerContext, name: string): string | undefined
export function timeFlag(
  context: HandlerContext,
  name: string,
  allowNone: true
): string | null | undefined
export function timeFlag(
  context: HandlerContext,
  name: string,
  allowNone = false
): string | null | undefined {
  const value = getOptionalStringFlagAllowingEmpty(context.flags, name)
  if (value === undefined) {
    return undefined
  }
  if (allowNone && (!value.trim() || value.trim().toLowerCase() === 'none')) {
    return null
  }
  const time = parseTaskTime(value)
  if (!time) {
    throw new RuntimeClientError('invalid_argument', `--${name} takes ${TIME_HINT}.`)
  }
  return time
}

export function trackerFlag(context: HandlerContext): TrackerAdapterId {
  const value = getRequiredStringFlag(context.flags, 'tracker').trim()
  if (!isTrackerAdapterId(value)) {
    throw new RuntimeClientError(
      'invalid_argument',
      '--tracker must be asana, local or custom:<id>. See `orca fleet-tasks trackers`.'
    )
  }
  return value
}

/**
 * The file holds a JSON list of tasks, or an object with a `tasks` list and, if it brings them,
 * a `features` list.
 */
function importFile(text: string): { items: unknown[]; features: unknown[] } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new RuntimeClientError('invalid_argument', `The import file is not JSON: ${reason}`)
  }
  const list = Array.isArray(parsed) ? parsed : jsonRecord(parsed)?.tasks
  if (!Array.isArray(list) || !list.length) {
    throw new RuntimeClientError(
      'invalid_argument',
      'The import file must be a JSON list of tasks, or {"tasks": [...], "features": [...]}, with at least one task.'
    )
  }
  const features = Array.isArray(parsed) ? [] : jsonRecord(parsed)?.features
  if (features !== undefined && !Array.isArray(features)) {
    throw new RuntimeClientError('invalid_argument', '"features" must be a JSON list.')
  }
  // The runtime checks each item's fields and names the item when one is wrong.
  return { items: list, features: features ?? [] }
}

function formatImport(result: TaskImportResult): string {
  const made = result.features.filter((feature) => feature.created)
  const found = result.features.length - made.length
  const notes = result.features.reduce((sum, feature) => sum + feature.log, 0)
  const featureLines = result.features.length
    ? [
        `${result.dryRun ? 'Features to make' : 'Features made'}: ${made.length ? made.map((f) => f.name).join(', ') : 'none'}${found ? ` (${found} already in the project)` : ''}`,
        ...(notes ? [`${result.dryRun ? 'Log notes to add' : 'Log notes added'}: ${notes}`] : []),
        ''
      ]
    : []
  const lines = result.tasks.map((task) => {
    const from = task.itemKey ? ` (${task.itemKey})` : ''
    const comments = task.comments ? `, ${task.comments} comments` : ''
    return `${task.key}${from}\t${task.status}${comments}\t${task.title}`
  })
  const first = result.tasks[0]?.key
  const last = result.tasks.at(-1)?.key
  const span = first === last ? first : `${first} to ${last}`
  lines.push(
    '',
    result.dryRun
      ? `Dry run: ${result.tasks.length} tasks would be made as ${span}. Nothing was saved.`
      : `Made ${result.tasks.length} tasks: ${span}.`
  )
  return [...featureLines, ...lines].join('\n')
}

export const FLEET_TASK_IMPORT_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks delete': async (context) => {
    const values = getRepeatedStringFlag(context.flags, 'task')
    if (!values.length) {
      throw new RuntimeClientError('invalid_argument', 'Name at least one task to delete.')
    }
    const refs = await Promise.all(values.map((value) => resolveTaskArg(context, value, 'task')))
    const [first] = refs
    if (refs.some((ref) => ref.adapter !== first.adapter || ref.sourceId !== first.sourceId)) {
      throw new RuntimeClientError(
        'invalid_argument',
        'All tasks in one delete must be in the same project.'
      )
    }
    const response = await context.client.call<{ key: string; title: string }[]>(
      'fleetTrackers.delete',
      { adapter: first.adapter, sourceId: first.sourceId, ids: refs.map((ref) => ref.id) }
    )
    printResult(response, context.json, (gone) =>
      gone.map((task) => `Deleted ${task.key} ${task.title}`).join('\n')
    )
  },
  'fleet-tasks import': async (context) => {
    const adapter = trackerFlag(context)
    const sourceId = getRequiredStringFlag(context.flags, 'source')
    const file = getRequiredStringFlag(context.flags, 'file')
    // Reuses the --body-file reader: a path from this folder, or - for stdin.
    const text =
      (await readTextOrFileFlag(new Map([['tasks-file', file]]), context.cwd, 'tasks', true)) ?? ''
    const params = {
      adapter,
      sourceId,
      dryRun: context.flags.has('dry-run'),
      ...importFile(text)
    }
    const bytes = Buffer.byteLength(JSON.stringify(params))
    // Leave room for the request's envelope around the params.
    if (bytes > MAX_LOCAL_RUNTIME_RPC_MESSAGE_BYTES - 16 * 1024) {
      throw new RuntimeClientError(
        'invalid_argument',
        `The import file is too big for one import (${Math.round(bytes / 1024)} KB; the limit is about 1 MB). Split it into smaller files. A later file can point at tasks from an earlier one with keys like FOR-12.`
      )
    }
    const response = await context.client.call<TaskImportResult>('fleetTrackers.import', params, {
      timeoutMs: 120_000
    })
    printResult(response, context.json, formatImport)
  }
}
