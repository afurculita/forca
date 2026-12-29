// Forca fork: `fleetCalls.search`, `.prep` and `.upcoming`, finding things in earlier calls
// (fleet/plans/calls.md, phase 3).
import { defineMethod, notShared } from '../../core'
import {
  FleetCallsPrepParams,
  FleetCallsSearchParams
} from '../../../../../shared/rpc-contract/fleet/fleet-calls-params'
import { callsRoot } from '../../../../fleet/calls/calls-store'
import { searchCalls } from '../../../../fleet/calls/call-search'
import { callPrep, upcomingCallPrep } from '../../../../fleet/calls/call-prep'

export const FLEET_CALLS_FIND_METHODS = [
  defineMethod({
    name: 'fleetCalls.search',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsSearchParams,
    handler: async (params) => ({
      hits: await searchCalls(callsRoot(), params.query, {
        ...(params.owner !== undefined ? { owner: params.owner } : {}),
        limit: params.limit ?? 30
      })
    })
  }),
  defineMethod({
    name: 'fleetCalls.prep',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsPrepParams,
    handler: async (params) => ({ prep: await callPrep(callsRoot(), params.owner) })
  }),
  defineMethod({
    name: 'fleetCalls.upcoming',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) =>
      upcomingCallPrep(callsRoot(), context.runtime.parts.catalog.listRepos())
  })
]
