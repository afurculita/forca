// Forca fork: loads the Tasks overview and keeps it current (fleet/plans/task-projects.md, phase 3).
import { useEffect, useState } from 'react'
import type { FleetOverview } from '../../../../../shared/fleet/trackers/overview-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { installVisibleRefresh } from '../../visible-refresh'

// Tasks change outside this page too (the CLI, an agent, another window).
const POLL_MS = 60_000

export function useFleetOverview(client: FleetTrackersClient): {
  overview: FleetOverview | null
  error: string | null
  loading: boolean
  reload: () => void
} {
  const [overview, setOverview] = useState<FleetOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const reload = (): void => setReloadKey((key) => key + 1)

  useEffect(() => onFleetTasksChanged(() => setReloadKey((key) => key + 1)), [])
  useEffect(() => installVisibleRefresh(() => setReloadKey((key) => key + 1), POLL_MS), [])

  useEffect(() => {
    let live = true
    setLoading(true)
    client
      .overview()
      .then((next) => {
        if (live) {
          setOverview(next)
          setError(null)
        }
      })
      .catch((caught) => live && setError(errorText(caught)))
      .then(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [client, reloadKey])

  return { overview, error, loading, reload }
}
