// Forca fork (FOR-545): the Tasks tab runtime calls the task page needs beyond the tracker client.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { CheckOutcome } from '../../../../../../../shared/fleet/trackers/task-history'
import type {
  FleetTask,
  FleetTaskRef
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../../../fleet-trackers-client'

export function loadChatFacts(
  client: FleetTrackersClient,
  sessionIds: readonly string[]
): Promise<ChatFacts[]> {
  return sessionIds.length
    ? callRuntimeRpc<ChatFacts[]>(client.target, 'fleetTrackers.chatFacts', { sessionIds })
    : Promise.resolve([])
}

export function saveCheckResult(
  client: FleetTrackersClient,
  ref: FleetTaskRef,
  outcome: CheckOutcome,
  note: string
): Promise<FleetTask> {
  return callRuntimeRpc<FleetTask>(client.target, 'fleetTrackers.checkResult', {
    ref,
    outcome,
    ...(note.trim() ? { note: note.trim() } : {})
  })
}
