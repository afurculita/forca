// Forca fork: runtime method for the reading view's layout plan. The model runs on this host with
// the user's Claude sign-in, and only when a reading view opens.
import { defineMethod, notShared } from '../../core'
import { FleetReadingPlanParams } from '../../../../../shared/rpc-contract/fleet/fleet-reading-params'
import { planReading } from '../../../../fleet/reading/reading-plan'

export const FLEET_READING_METHODS = [
  defineMethod({
    name: 'fleetReading.plan',
    ...notShared('workspace'),
    params: FleetReadingPlanParams,
    handler: async (request, context) =>
      planReading(
        {
          getSettings: () => context.runtime.requireStore().getSettings(),
          getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
        },
        request,
        context.signal
      )
  })
]
