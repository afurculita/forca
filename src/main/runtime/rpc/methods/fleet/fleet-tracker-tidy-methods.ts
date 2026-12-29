// Forca fork: Tasks tidies itself; the app window asks for a pass now and then and shows the
// receipts it returns, each with Undo (fleet/plans/task-keys-features.md, phase 5).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import { FleetTrackerUndoTidyParams } from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { runTidy, undoTidy, type TidyResult } from '../../../../fleet/trackers/tidy/tidy-run'
import { chatLiveCheck } from '../../../../fleet/trackers/tidy/tidy-chat-live'
import { takeUnshownReceipts } from '../../../../fleet/trackers/tidy/tidy-store'

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

// Windows ask at the same time; they share the pass that is running.
let running: Promise<TidyResult> | null = null

async function tidyOnce(context: RpcContext): Promise<TidyResult> {
  running ??= chatLiveCheck(context.runtime)
    .then((isChatLive) => runTidy(repos(context), isChatLive))
    .finally(() => {
      running = null
    })
  return running
}

export const FLEET_TRACKER_TIDY_METHODS = [
  defineMethod({
    // One pass, then the receipts no window has shown yet.
    name: 'fleetTrackers.tidy',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => {
      const result = await tidyOnce(context)
      if (result.plansClosed || result.tasksReset) {
        noteFleetTasksChanged(null)
      }
      return takeUnshownReceipts()
    }
  }),
  defineMethod({
    name: 'fleetTrackers.undoTidy',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerUndoTidyParams,
    handler: async ({ id }, context) => noteFleetTasksChanged(await undoTidy(repos(context), id))
  })
]
