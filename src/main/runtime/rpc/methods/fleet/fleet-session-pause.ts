// Forca fork: pause and resume a chat (fleet/plans/pause-session.md). They run on the chat's host,
// which owns its agent's processes.
import { defineMethod, notShared } from '../../core'
import {
  FleetSessionPauseIdParams,
  FleetSessionPauseParams
} from '../../../../../shared/rpc-contract/fleet/fleet-session-pause-params'
import {
  pauseSession,
  readSessionPause,
  resumeSession
} from '../../../../fleet/session-pause/session-pause'

export const FLEET_SESSION_PAUSE_METHODS = [
  defineMethod({
    name: 'fleetSessionPause.get',
    ...notShared('workspace'),
    params: FleetSessionPauseIdParams,
    handler: async ({ sessionId }) => ({ pause: readSessionPause(sessionId) })
  }),
  defineMethod({
    name: 'fleetSessionPause.pause',
    ...notShared('workspace'),
    params: FleetSessionPauseParams,
    handler: async ({ sessionId, level }) => ({ pause: await pauseSession(sessionId, level) })
  }),
  defineMethod({
    name: 'fleetSessionPause.resume',
    ...notShared('workspace'),
    params: FleetSessionPauseIdParams,
    handler: async ({ sessionId }) => ({ resumed: await resumeSession(sessionId) })
  })
]
