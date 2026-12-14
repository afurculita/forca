// Forca fork: the recap model choice, read once per host and shared by every recap on screen.
import { useCallback, useEffect, useState } from 'react'
import type { SessionRecapModel } from '../../../../shared/fleet/session-recap/session-recap-types'
import type { SessionRecapClient } from './session-recap-client'

const listeners = new Set<(model: SessionRecapModel) => void>()
let shared: SessionRecapModel | null = null

export function useSessionRecapModel(
  client: SessionRecapClient
): [SessionRecapModel | null, (model: SessionRecapModel) => void] {
  const [model, setLocal] = useState<SessionRecapModel | null>(shared)
  useEffect(() => {
    listeners.add(setLocal)
    if (shared === null) {
      client
        .config()
        .then((config) => {
          shared = config.model
          listeners.forEach((listener) => listener(config.model))
        })
        .catch(() => setLocal('haiku'))
    }
    return () => {
      listeners.delete(setLocal)
    }
  }, [client])
  const choose = useCallback(
    (next: SessionRecapModel) => {
      shared = next
      listeners.forEach((listener) => listener(next))
      client.setConfig(next).catch(() => undefined)
    },
    [client]
  )
  return [model, choose]
}
