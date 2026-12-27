// Forca fork: the renderer tells this runtime which shared terminals agents may only read.
import { defineMethod, notShared } from '../../core'
import { FleetSharedTabsReadOnlyParams } from '../../../../../shared/rpc-contract/fleet/fleet-shared-tabs-params'
import { setReadOnlySharedTerminals } from '../../../../fleet/shared-tabs/read-only-terminals'

export const FLEET_SHARED_TABS_METHODS = [
  defineMethod({
    name: 'fleetSharedTabs.setReadOnlyTerminals',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSharedTabsReadOnlyParams,
    handler: async ({ worktreeId, ptyIds }) => {
      setReadOnlySharedTerminals(worktreeId, ptyIds)
      return { count: ptyIds.length }
    }
  })
]
