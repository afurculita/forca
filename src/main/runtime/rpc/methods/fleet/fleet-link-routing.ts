// Forca fork: runtime method that asks Haiku which space an unsure link belongs to
// (fleet/plans/link-routing.md, step 7). Runs only when Settings › Links › "Ask Haiku" is on.
import { defineMethod, notShared } from '../../core'
import { FleetLinkRoutingAskParams } from '../../../../../shared/rpc-contract/fleet/fleet-link-routing-params'
import { askHaikuForLink } from '../../../../fleet/link/link-haiku'

export const FLEET_LINK_ROUTING_METHODS = [
  defineMethod({
    name: 'fleetLinkRouting.ask',
    ...notShared('workspace'),
    params: FleetLinkRoutingAskParams,
    handler: async (request, context) =>
      askHaikuForLink(
        {
          getSettings: () => context.runtime.requireStore().getSettings(),
          getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
        },
        request,
        context.signal
      )
  })
]
