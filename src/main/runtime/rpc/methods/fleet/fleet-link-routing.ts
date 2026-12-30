// Forca fork: runtime method that asks Haiku which space an unsure link belongs to
// (fleet/plans/link-routing.md, step 7). Runs only when Settings › Links › "Ask Haiku" is on.
// Also `fleetLinkRouting.goTo`, behind `orca go <url>` (fleet/plans/forca-urls.md, FOR-424).
import { defineMethod, notShared } from '../../core'
import {
  FleetLinkRoutingAskParams,
  FleetLinkRoutingGoToParams
} from '../../../../../shared/rpc-contract/fleet/fleet-link-routing-params'
import { askHaikuForLink } from '../../../../fleet/link/link-haiku'
import { openForcaUrlOnHost } from '../../../../fleet/forca-url/forca-url-port'

export const FLEET_LINK_ROUTING_METHODS = [
  defineMethod({
    name: 'fleetLinkRouting.ask',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetLinkRoutingAskParams,
    handler: async (request, context) =>
      askHaikuForLink(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetLinkRouting.goTo',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetLinkRoutingGoToParams,
    handler: (request) => openForcaUrlOnHost(request.url)
  })
]
