// Forca fork: a Verify task's result: saved on the task, which then closes, like an answer closes
// a Decide task (fleet/plans/tasks-redesign.md, Data changes 2).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import { FleetTrackerCheckResultParams } from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { trackerAdapter, unsupported } from '../../../../fleet/trackers/tracker-service'

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

export const FLEET_TRACKER_CHECK_METHODS = [
  defineMethod({
    name: 'fleetTrackers.checkResult',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerCheckResultParams,
    handler: async ({ ref, outcome, note, actor }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      return noteFleetTasksChanged(
        await (adapter.recordCheck ?? unsupported('update'))(
          ref.sourceId,
          ref.id,
          { outcome, ...(note ? { note } : {}) },
          actor
        )
      )
    }
  })
]
