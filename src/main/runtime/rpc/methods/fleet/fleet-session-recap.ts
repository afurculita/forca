// Forca fork: runtime methods for the session recap (fleet/plans/session-recap.md). They run on
// the chat's host, so a remote chat's recap lives and is written where the chat runs.
import { defineMethod, notShared } from '../../core'
import {
  FleetSessionRecapCatchUpParams,
  FleetSessionRecapConfigParams,
  FleetSessionRecapFactsParams,
  FleetSessionRecapIdParams,
  FleetSessionRecapSummarizeParams
} from '../../../../../shared/rpc-contract/fleet/fleet-session-recap-params'
import {
  readSessionRecap,
  readSessionRecapConfig,
  saveSessionRecapConfig,
  saveSessionRecapFacts
} from '../../../../fleet/session-recap/session-recap-store'
import {
  catchUpSession,
  summarizeSession
} from '../../../../fleet/session-recap/session-recap-summarize'
import { catchUpIntoChat } from '../../../../fleet/session-recap/session-recap-chat-write'

export const FLEET_SESSION_RECAP_METHODS = [
  defineMethod({
    name: 'fleetSessionRecap.get',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionRecapIdParams,
    handler: async ({ sessionId }) => readSessionRecap(sessionId)
  }),
  defineMethod({
    name: 'fleetSessionRecap.saveFacts',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionRecapFactsParams,
    handler: async ({ sessionId, facts }) => saveSessionRecapFacts(sessionId, facts)
  }),
  defineMethod({
    name: 'fleetSessionRecap.summarize',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionRecapSummarizeParams,
    handler: async (input, context) =>
      summarizeSession(
        {
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        input,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetSessionRecap.catchUp',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionRecapCatchUpParams,
    handler: async (input, context) =>
      catchUpIntoChat(input, () =>
        catchUpSession(
          {
            getAgentEnvironment: () =>
              context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
          },
          input,
          context.signal
        )
      )
  }),
  defineMethod({
    name: 'fleetSessionRecap.config',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async () => readSessionRecapConfig()
  }),
  defineMethod({
    name: 'fleetSessionRecap.setConfig',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('settings-write'),
    params: FleetSessionRecapConfigParams,
    handler: async (config) => saveSessionRecapConfig(config)
  })
]
