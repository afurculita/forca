// Forca fork (FOR-546): loads one project's Roadmap, keeps it current and moves plans on it.
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { translate } from '@/i18n/i18n'
import type { GoalHorizon } from '../../../../../../../shared/fleet/trackers/goal-types'
import type {
  FleetRoadmap,
  RoadmapPlan
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import { errorText, type FleetTrackersClient } from '../../../fleet-trackers-client'
import { onFleetTasksChanged } from '../../../work/fleet-task-change-events'
import { installVisibleRefresh } from '../../../../visible-refresh'
import { forgetFleetGoals } from '../../../task-page/use-fleet-goals'
import { dropOrders, movedRoadmap } from './roadmap-model'

const POLL_MS = 60_000
const CALL = { timeoutMs: 45_000 }

export function loadRoadmap(client: FleetTrackersClient, projectId: string): Promise<FleetRoadmap> {
  return callRuntimeRpc<FleetRoadmap>(client.target, 'fleetTrackers.roadmap', { projectId }, CALL)
}

export function setGoalHorizon(
  client: FleetTrackersClient,
  id: string,
  horizon: GoalHorizon | null,
  order: number | null | undefined
): Promise<unknown> {
  const params = order === undefined ? { id, horizon } : { id, horizon, order }
  return callRuntimeRpc(client.target, 'fleetTrackers.setGoalHorizon', params, CALL)
}

export type RoadmapMove = {
  plan: RoadmapPlan
  /** Null goes back to the column the plan's tasks give it. */
  horizon: GoalHorizon | null
  /** The plans of the cell it lands in and its place there; absent keeps its order. */
  into?: { cell: readonly RoadmapPlan[]; index: number }
}

export function useRoadmap(
  client: FleetTrackersClient,
  projectId: string
): {
  roadmap: FleetRoadmap | null
  error: string | null
  move: (move: RoadmapMove) => void
} {
  const [loaded, setLoaded] = useState<FleetRoadmap | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => onFleetTasksChanged(reload), [reload])
  useEffect(() => installVisibleRefresh(reload, POLL_MS), [reload])
  useEffect(() => {
    let live = true
    loadRoadmap(client, projectId).then(
      (next) => {
        if (live) {
          setLoaded(next)
          setError(null)
        }
      },
      (caught) => live && setError(errorText(caught))
    )
    return () => {
      live = false
    }
  }, [client, projectId, reloadKey])

  const move = useCallback(
    ({ plan, horizon, into }: RoadmapMove): void => {
      const id = plan.goal.id
      const orders = into ? dropOrders(into.cell, id, into.index) : []
      // Reset clears the place too; a menu move keeps it; a drop sets it.
      const own = horizon === null ? null : orders.find((entry) => entry.id === id)?.order
      const others = orders.filter((entry) => entry.id !== id)
      const changed = own === undefined ? others : [...others, { id, order: own }]
      setLoaded((current) => (current ? movedRoadmap(current, changed, { id, horizon }) : current))
      void (async () => {
        try {
          await setGoalHorizon(client, id, horizon, own)
          // Neighbours keep their column; only their place in it changes.
          for (const entry of others) {
            await client.saveGoal({ id: entry.id, order: entry.order })
          }
        } catch (caught) {
          toast.error(
            translate('fleet.tasksTab.roadmap.moveFailed', 'Could not move the plan: {{error}}', {
              error: errorText(caught)
            })
          )
        }
        forgetFleetGoals()
        reload()
      })()
    },
    [client, reload]
  )

  return { roadmap: loaded, error, move }
}
