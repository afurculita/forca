// Forca fork: runtime methods for the Tasks tab: the Roadmap and its drag, chat facts, the
// Decisions log and the Activity feed (fleet/plans/tasks-redesign.md).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import {
  FleetTasksActivityParams,
  FleetTasksChatFactsParams,
  FleetTasksProjectParams,
  FleetTasksSetHorizonParams
} from '../../../../../shared/rpc-contract/fleet/fleet-tasks-tab-params'
import { saveGoal } from '../../../../fleet/trackers/goals/goal-store'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { fleetRoadmap } from '../../../../fleet/trackers/tasks-tab/fleet-roadmap'
import { chatFacts } from '../../../../fleet/trackers/tasks-tab/chat-facts'
import { memoryDecisions } from '../../../../fleet/trackers/tasks-tab/memory-decisions'
import { projectActivity } from '../../../../fleet/trackers/tasks-tab/project-activity'

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

/** The Activity feed's default reach when no start is given. */
const ACTIVITY_DAYS = 14

export const FLEET_TRACKER_TAB_METHODS = [
  defineMethod({
    name: 'fleetTrackers.roadmap',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTasksProjectParams,
    handler: async ({ projectId }, context) => fleetRoadmap(repos(context), projectId)
  }),
  defineMethod({
    name: 'fleetTrackers.setGoalHorizon',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTasksSetHorizonParams,
    handler: async ({ id, horizon, order }, context) =>
      noteFleetTasksChanged(
        await saveGoal(
          repos(context),
          { id, horizon, ...(order !== undefined ? { order } : {}) },
          { byPerson: isPersonRpcCaller(context) }
        )
      )
  }),
  defineMethod({
    name: 'fleetTrackers.chatFacts',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTasksChatFactsParams,
    handler: async ({ sessionIds }, context) => chatFacts(context.runtime, sessionIds)
  }),
  defineMethod({
    name: 'fleetTrackers.decisions',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTasksProjectParams,
    handler: async ({ projectId }, context) => memoryDecisions(repos(context), projectId)
  }),
  defineMethod({
    name: 'fleetTrackers.activity',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTasksActivityParams,
    handler: async ({ projectId, since, until, offsetMinutes }, context) =>
      projectActivity(repos(context), {
        projectId,
        since: since ?? new Date(Date.now() - ACTIVITY_DAYS * 86_400_000).toISOString(),
        until: until ?? new Date().toISOString(),
        offsetMinutes: offsetMinutes ?? -new Date().getTimezoneOffset()
      })
  })
]
