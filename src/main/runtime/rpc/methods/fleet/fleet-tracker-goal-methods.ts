// Forca fork: runtime methods for goals: plans and features, each in a project
// (fleet/plans/task-projects.md, fleet/plans/task-keys-features.md).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import {
  FleetTrackerAddGoalLogParams,
  FleetTrackerGoalIdParams,
  FleetTrackerSaveGoalParams
} from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { addGoalLog, removeGoal, saveGoal } from '../../../../fleet/trackers/goals/goal-store'
import { author } from '../../../../fleet/trackers/local/local-task-view'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { fleetGoals } from '../../../../fleet/trackers/overview/fleet-overview'

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

export const FLEET_TRACKER_GOAL_METHODS = [
  defineMethod({
    name: 'fleetTrackers.goals',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => fleetGoals(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.saveGoal',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerSaveGoalParams,
    // Approving a plan is the person's: the app's buttons call here as the desktop or a phone;
    // agents call through the `orca` CLI, plugins as themselves (fleet/plans/task-keys-features.md, phase 3).
    handler: async ({ goal }, context) =>
      noteFleetTasksChanged(
        await saveGoal(repos(context), goal, { byPerson: isPersonRpcCaller(context) })
      )
  }),
  defineMethod({
    name: 'fleetTrackers.removeGoal',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerGoalIdParams,
    handler: async ({ id }, context) => noteFleetTasksChanged(await removeGoal(repos(context), id))
  }),
  defineMethod({
    name: 'fleetTrackers.addGoalLog',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerAddGoalLogParams,
    handler: async ({ id, bodyMarkdown, at }, context) => {
      const { added } = await addGoalLog(repos(context), id, [
        { body: bodyMarkdown, author: author(), ...(at ? { at } : {}) }
      ])
      return noteFleetTasksChanged(added[0])
    }
  })
]
