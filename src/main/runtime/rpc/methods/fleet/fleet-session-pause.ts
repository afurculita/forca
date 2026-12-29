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
import { findChatWorkers } from '../../../../fleet/session-pause/session-pause-workers'

export const FLEET_SESSION_PAUSE_METHODS = [
  defineMethod({
    name: 'fleetSessionPause.get',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionPauseIdParams,
    handler: async ({ sessionId }) => ({ pause: readSessionPause(sessionId) })
  }),
  defineMethod({
    name: 'fleetSessionPause.pause',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionPauseParams,
    handler: async ({ sessionId, level }, { runtime }) => ({
      pause: await pauseSession(
        sessionId,
        level,
        findChatWorkers(
          {
            getExistingOrchestrationDb: () =>
              runtime.parts.orchestration.getExistingOrchestrationDb(),
            getTerminalPtyIdForHandle: (handle) =>
              runtime.parts.records.getTerminalPtyIdForHandle(handle)
          },
          sessionId
        )
      )
    })
  }),
  defineMethod({
    name: 'fleetSessionPause.resume',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetSessionPauseIdParams,
    handler: async ({ sessionId }) => ({ resumed: await resumeSession(sessionId) })
  })
]
