// Forca fork: runtime methods for moving a project's history into Local tasks (delete, import),
// and the guards that stop other trackers from silently dropping Local-only fields
// (fleet/plans/task-trackers.md).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import {
  FleetTrackerDeleteParams,
  FleetTrackerImportParams
} from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { trackerAdapter, unsupported } from '../../../../fleet/trackers/tracker-service'
import { TrackerUserError, type TrackerAdapter } from '../../../../fleet/trackers/tracker-adapter'
import type { TaskPatch } from '../../../../../shared/fleet/trackers/tracker-types'

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

/**
 * Goals, blocked and waits-on reach only trackers that keep them, and set times (created, done,
 * comment) are Local only, so no tracker silently drops a field it was given.
 */
export async function assertKeptFields(
  adapter: TrackerAdapter,
  fields: TaskPatch & { createdAt?: string; at?: string }
): Promise<void> {
  const planning =
    fields.goalId !== undefined ||
    fields.blockedReason !== undefined ||
    fields.waitsOn !== undefined ||
    fields.cameFrom !== undefined
  const times =
    fields.doneAt !== undefined || fields.createdAt !== undefined || fields.at !== undefined
  const structured = fields.decision !== undefined || fields.check !== undefined
  if (!planning && !times && !structured) {
    return
  }
  const described = await adapter.describe()
  if (planning && !described.capabilities.includes('planning')) {
    unsupported('planning')
  }
  if (times && described.id !== 'local') {
    throw new TrackerUserError('Only Local tasks take a created, done or comment time.')
  }
  if (structured && described.id !== 'local') {
    throw new TrackerUserError('Only Local tasks keep decision options and check steps.')
  }
}

export const FLEET_TRACKER_HISTORY_METHODS = [
  defineMethod({
    name: 'fleetTrackers.delete',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerDeleteParams,
    handler: async ({ adapter, sourceId, ids }, context) =>
      noteFleetTasksChanged(
        await ((await trackerAdapter(adapter, repos(context))).delete ?? unsupported('delete'))(
          sourceId,
          ids
        )
      )
  }),
  defineMethod({
    name: 'fleetTrackers.import',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerImportParams,
    handler: async ({ adapter, sourceId, items, dryRun, features }, context) => {
      const tracker = await trackerAdapter(adapter, repos(context))
      const result = await (tracker.importTasks ?? unsupported('import'))(
        sourceId,
        items,
        dryRun,
        features ?? []
      )
      return dryRun ? result : noteFleetTasksChanged(result)
    }
  })
]
