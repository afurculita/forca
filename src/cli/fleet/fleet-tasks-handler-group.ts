// Forca fork: routes `orca fleet-tasks ...` (fleet/plans/task-trackers.md, phase 5).
import type { HandlerGroup } from '../dispatch/handler-group-manifest'

export const FLEET_TASKS_HANDLER_GROUP: HandlerGroup = {
  name: 'fleet-tasks',
  keys: [
    'fleet-tasks trackers',
    'fleet-tasks sources',
    'fleet-tasks list',
    'fleet-tasks show',
    'fleet-tasks create',
    'fleet-tasks update',
    'fleet-tasks comment list',
    'fleet-tasks comment add',
    'fleet-tasks delete',
    'fleet-tasks import',
    'fleet-tasks store',
    'fleet-tasks finish',
    'fleet-tasks commits',
    'fleet-tasks summarize',
    'fleet-tasks ask',
    'fleet-tasks check',
    'fleet-tasks check-result',
    'fleet-tasks follow',
    'fleet-tasks next',
    'fleet-tasks goals list',
    'fleet-tasks goals create',
    'fleet-tasks goals update',
    'fleet-tasks goals log list',
    'fleet-tasks goals log add'
  ],
  load: async () => (await import('./fleet-tasks.js')).FLEET_TASKS_HANDLERS
}
