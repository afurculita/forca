// Forca fork: the goals list, shared by every picker and badge on the fleet Tasks page.
import { useEffect, useState } from 'react'
import type { FleetGoal, GoalColor } from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'

let version = 0
const listeners = new Set<(next: number) => void>()
const cache = new WeakMap<FleetTrackersClient, FleetGoal[]>()

/** Goals on the client's host; reloads after `forgetFleetGoals()`. */
export function useFleetGoals(client: FleetTrackersClient, enabled = true): FleetGoal[] {
  const [goals, setGoals] = useState<FleetGoal[]>(() => cache.get(client) ?? [])
  const [seenVersion, setSeenVersion] = useState(version)

  useEffect(() => {
    listeners.add(setSeenVersion)
    return () => {
      listeners.delete(setSeenVersion)
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      return
    }
    let live = true
    client
      .goals()
      .then((loaded) => {
        cache.set(client, loaded)
        if (live) {
          setGoals(loaded)
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [client, enabled, seenVersion])

  return goals
}

/** After a goal is saved or removed, every open picker and badge reloads. */
export function forgetFleetGoals(): void {
  version += 1
  for (const listener of listeners) {
    listener(version)
  }
}

export const GOAL_DOT: Record<GoalColor, string> = {
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  violet: 'bg-violet-500',
  pink: 'bg-pink-500',
  teal: 'bg-teal-500',
  gray: 'bg-muted-foreground/60'
}

export function goalDot(goal: FleetGoal | undefined): string {
  return goal?.color ? GOAL_DOT[goal.color] : 'bg-muted-foreground/60'
}
