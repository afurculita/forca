// Forca fork: runtime method for the reading view's layout plan. The model runs on this host with
// the user's Claude sign-in, and only when a reading view opens or the reader asks for "Simpler",
// a claim check or "Test me".
import { defineMethod, notShared } from '../../core'
import {
  FleetReadingClaimParams,
  FleetReadingPlanParams,
  FleetReadingQuizParams,
  FleetReadingSimplerParams
} from '../../../../../shared/rpc-contract/fleet/fleet-reading-params'
import { planReading } from '../../../../fleet/reading/reading-plan'
import { checkClaim } from '../../../../fleet/reading/reading-claim'
import { quizReading } from '../../../../fleet/reading/reading-quiz'
import { simplifyReading } from '../../../../fleet/reading/reading-simpler'

export const FLEET_READING_METHODS = [
  defineMethod({
    name: 'fleetReading.plan',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetReadingPlanParams,
    handler: async (request, context) =>
      planReading(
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
    name: 'fleetReading.simpler',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetReadingSimplerParams,
    handler: async (request, context) =>
      simplifyReading(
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
    name: 'fleetReading.quiz',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetReadingQuizParams,
    handler: async (request, context) =>
      quizReading(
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
    name: 'fleetReading.checkClaim',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetReadingClaimParams,
    handler: async (request, context) =>
      checkClaim(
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
