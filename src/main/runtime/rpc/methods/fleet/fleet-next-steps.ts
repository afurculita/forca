// Forca fork: runtime method for the next-step buttons under a chat's last reply. The model runs on
// the chat's host with the user's Claude sign-in.
import { defineMethod, notShared } from '../../core'
import { FleetNextStepsSuggestParams } from '../../../../../shared/rpc-contract/fleet/fleet-next-steps-params'
import { suggestNextSteps } from '../../../../fleet/next-steps/next-steps-run'

export const FLEET_NEXT_STEPS_METHODS = [
  defineMethod({
    name: 'fleetNextSteps.suggest',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetNextStepsSuggestParams,
    handler: async (request, context) =>
      suggestNextSteps(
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
