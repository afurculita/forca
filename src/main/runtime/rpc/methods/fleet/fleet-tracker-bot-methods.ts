// Forca fork: runtime methods for Forca Tasks in bots (fleet/plans/tasks-redesign.md, "In bots").
import { defineMethod, notShared } from '../../core'
import {
  FleetBotItemLinkTaskParams,
  FleetBotTasksParams,
  FleetSendToBotParams
} from '../../../../../shared/rpc-contract/fleet/fleet-bot-tasks-params'
import { botTasks, linkBotItemTask, sendToBotHome } from '../../../../fleet/trackers/bots/bot-tasks'

export const FLEET_TRACKER_BOT_METHODS = [
  defineMethod({
    name: 'fleetTrackers.botTasks',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetBotTasksParams,
    handler: async (params, { runtime }) =>
      botTasks(() => runtime.parts.catalog.listRepos(), runtime.parts.bots.records.list(), params)
  }),
  defineMethod({
    name: 'fleetTrackers.sendToBot',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSendToBotParams,
    handler: async ({ botId, prompt }, { runtime }) => sendToBotHome(runtime, botId, prompt)
  }),
  defineMethod({
    name: 'fleetTrackers.botItemLinkTask',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetBotItemLinkTaskParams,
    handler: async (params, context) => linkBotItemTask(context, params)
  })
]
