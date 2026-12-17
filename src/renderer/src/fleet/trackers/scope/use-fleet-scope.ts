// Forca fork: loads a goal's or project's tasks and keeps them current (fleet/plans/task-projects.md, phase 4).
import { useEffect, useState } from 'react'
import type { FleetScope, FleetScopeRef } from '../../../../../shared/fleet/trackers/overview-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { installVisibleRefresh } from '../../visible-refresh'

// Tasks change outside this page too (the CLI, an agent, another window).
const POLL_MS = 60_000

export function useFleetScope(
  client: FleetTrackersClient,
  scope: FleetScopeRef
): { data: FleetScope | null; error: string | null; loading: boolean; reload: () => void } {
  // Loaded data belongs to one page, so opening another never shows the last one's tasks.
  const scopeKey = `${scope.kind}:${scope.id}`
  const [loaded, setLoaded] = useState<{ key: string; data: FleetScope } | null>(null)
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null)
  const [loadingKey, setLoadingKey] = useState<string | null>(scopeKey)
  const [reloadKey, setReloadKey] = useState(0)
  const reload = (): void => setReloadKey((key) => key + 1)

  useEffect(() => onFleetTasksChanged(() => setReloadKey((key) => key + 1)), [])
  useEffect(() => installVisibleRefresh(() => setReloadKey((key) => key + 1), POLL_MS), [])

  const { kind, id } = scope
  useEffect(() => {
    let live = true
    const key = `${kind}:${id}`
    setLoadingKey(key)
    client
      .scope({ kind, id })
      .then((next) => {
        if (live) {
          setLoaded({ key, data: next })
          setFailure(null)
        }
      })
      .catch((caught) => live && setFailure({ key, message: errorText(caught) }))
      .then(() => live && setLoadingKey(null))
    return () => {
      live = false
    }
  }, [client, kind, id, reloadKey])

  return {
    data: loaded?.key === scopeKey ? loaded.data : null,
    error: failure?.key === scopeKey ? failure.message : null,
    loading: loadingKey === scopeKey,
    reload
  }
}
