// Forca fork: the goals a chat worked on, for its recap (fleet/plans/work-tracking.md, phase C).
// Read when shown, when a turn starts or ends, every half minute while the agent works, and when a
// task changes in this window.
import { useEffect, useMemo, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { ChatGoalWork } from '../../../../shared/fleet/trackers/overview-types'
import { fleetTrackersClient } from '../trackers/fleet-trackers-client'
import { installVisibleRefresh } from '../visible-refresh'
import { onFleetTasksChanged } from '../trackers/work/fleet-task-change-events'

const NONE: readonly ChatGoalWork[] = []
const WORKING_POLL_MS = 30_000

export function useChatWork({
  target,
  chatId,
  working,
  enabled = true
}: {
  target: RuntimeClientTarget
  chatId: string
  working: boolean
  enabled?: boolean
}): readonly ChatGoalWork[] {
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const [goals, setGoals] = useState<readonly ChatGoalWork[]>(NONE)
  const [tick, setTick] = useState(0)

  useEffect(() => onFleetTasksChanged(() => setTick((n) => n + 1)), [])
  useEffect(() => {
    if (!working || !enabled) {
      return
    }
    return installVisibleRefresh(() => setTick((n) => n + 1), WORKING_POLL_MS)
  }, [enabled, working])
  useEffect(() => {
    if (!enabled) {
      return
    }
    let live = true
    client
      .chatWork(chatId)
      .then((work) => live && setGoals(work.goals.length ? work.goals : NONE))
      // A host without tasks, or an older one without this method, shows no line.
      .catch(() => live && setGoals(NONE))
    return () => {
      live = false
    }
  }, [chatId, client, enabled, tick, working])
  return goals
}
