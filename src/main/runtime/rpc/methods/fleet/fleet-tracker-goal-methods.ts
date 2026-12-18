// Forca fork: runtime methods for goals: plans and features, each in a project
// (fleet/plans/task-projects.md, fleet/plans/task-keys-features.md).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import {
  FleetTrackerGoalIdParams,
  FleetTrackerSaveGoalParams
} from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { removeGoal, saveGoal } from '../../../../fleet/trackers/goals/goal-store'
import { fleetGoals } from '../../../../fleet/trackers/overview/fleet-overview'

const repos = (context: Pick<RpcContext, 'runtime'>) => () => context.runtime.listRepos()

export const FLEET_TRACKER_GOAL_METHODS = [
  defineMethod({
    name: 'fleetTrackers.goals',
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => fleetGoals(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.saveGoal',
    ...notShared('workspace'),
    params: FleetTrackerSaveGoalParams,
    handler: async ({ goal }) => noteFleetTasksChanged(await saveGoal(goal))
  }),
  defineMethod({
    name: 'fleetTrackers.removeGoal',
    ...notShared('workspace'),
    params: FleetTrackerGoalIdParams,
    handler: async ({ id }) => noteFleetTasksChanged(await removeGoal(id))
  })
]
