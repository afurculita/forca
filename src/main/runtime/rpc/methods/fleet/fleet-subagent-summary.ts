// Forca fork: runtime method for the subagent cards' Haiku summary. The model runs on the chat's
// host with the user's Claude sign-in.
import { defineMethod, notShared } from '../../core'
import { FleetSubagentSummarizeParams } from '../../../../../shared/rpc-contract/fleet/fleet-subagent-summary-params'
import { summarizeSubagent } from '../../../../fleet/subagent-summary/subagent-summary-run'

export const FLEET_SUBAGENT_SUMMARY_METHODS = [
  defineMethod({
    name: 'fleetSubagentSummary.summarize',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSubagentSummarizeParams,
    handler: async (request, context) =>
      summarizeSubagent(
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
