// Forca fork: runtime methods for "Find icons" (fleet/plans/spaces-rooms.md). The model runs on this
// machine with the user's Claude sign-in; the project's files are read by the caller.
import { defineMethod, notShared } from '../../core'
import { FleetIconsAiPickParams } from '../../../../../shared/rpc-contract/fleet/fleet-icons-params'
import { pickIconWithAi } from '../../../../fleet/spaces-icons/icon-ai-pick-run'

export const FLEET_ICONS_METHODS = [
  defineMethod({
    name: 'fleetIcons.aiPick',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetIconsAiPickParams,
    handler: async (request, context) =>
      pickIconWithAi(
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
