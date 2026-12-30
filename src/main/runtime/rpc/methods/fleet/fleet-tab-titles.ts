// Forca fork: runtime method for the short AI names in the sidebar's Tabs list. The model runs on
// this computer with the user's Claude sign-in.
import { defineMethod, notShared } from '../../core'
import { FleetTabTitlesNameParams } from '../../../../../shared/rpc-contract/fleet/fleet-tab-titles-params'
import { nameTabs } from '../../../../fleet/tab-titles/tab-titles-run'

export const FLEET_TAB_TITLES_METHODS = [
  defineMethod({
    name: 'fleetTabTitles.name',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTabTitlesNameParams,
    handler: async (request, context) =>
      nameTabs(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  })
]
