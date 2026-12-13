import { useEffect, useState } from 'react'
import type {
  TrackerAdapterId,
  TrackerCapability,
  TrackerFields
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'

const EMPTY: TrackerFields = { statuses: [], people: [], labels: [], priorities: [] }
const cache = new Map<string, { at: number; fields: TrackerFields }>()
const TTL_MS = 60_000
let version = 0
const listeners = new Set<(next: number) => void>()

/** Statuses, people, labels and priorities for one source, shared by the list, detail and create form. */
export function useFleetTaskFields(
  client: FleetTrackersClient,
  adapter: TrackerAdapterId | null,
  sourceId: string | null,
  capabilities: readonly TrackerCapability[]
): TrackerFields {
  const key = adapter && sourceId ? `${adapter}\u0000${sourceId}` : null
  const supported = capabilities.includes('fields')
  const [fields, setFields] = useState<TrackerFields>(() =>
    key ? (cache.get(key)?.fields ?? EMPTY) : EMPTY
  )
  const [seenVersion, setSeenVersion] = useState(version)

  useEffect(() => {
    listeners.add(setSeenVersion)
    return () => {
      listeners.delete(setSeenVersion)
    }
  }, [])

  useEffect(() => {
    if (!key || !adapter || !sourceId || !supported) {
      setFields(EMPTY)
      return
    }
    const cached = cache.get(key)
    if (cached) {
      setFields(cached.fields)
      if (Date.now() - cached.at < TTL_MS) {
        return
      }
    }
    let live = true
    client
      .fields(adapter, sourceId)
      .then((loaded) => {
        cache.set(key, { at: Date.now(), fields: loaded })
        if (live) {
          setFields(loaded)
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [adapter, client, key, seenVersion, sourceId, supported])

  return fields
}

/** After a new label or person is saved, every open picker reloads its fields. */
export function forgetFleetTaskFields(): void {
  cache.clear()
  version += 1
  for (const listener of listeners) {
    listener(version)
  }
}
