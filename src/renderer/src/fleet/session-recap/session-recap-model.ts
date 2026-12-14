// Forca fork: the recap settings (model, minutes before the away card), read once and shared by
// every recap on screen. A change shows at once everywhere and is saved on the host.
import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_SESSION_RECAP_CONFIG,
  type SessionRecapConfig
} from '../../../../shared/fleet/session-recap/session-recap-types'
import type { SessionRecapClient } from './session-recap-client'

const listeners = new Set<(config: SessionRecapConfig) => void>()
let shared: SessionRecapConfig | null = null

function publish(config: SessionRecapConfig): void {
  shared = config
  listeners.forEach((listener) => listener(config))
}

export function useSessionRecapConfig(
  client: SessionRecapClient
): [SessionRecapConfig | null, (change: Partial<SessionRecapConfig>) => void] {
  const [config, setLocal] = useState<SessionRecapConfig | null>(shared)
  useEffect(() => {
    listeners.add(setLocal)
    if (shared === null) {
      client
        .config()
        .then(publish)
        .catch(() => setLocal(DEFAULT_SESSION_RECAP_CONFIG))
    }
    return () => {
      listeners.delete(setLocal)
    }
  }, [client])
  const update = useCallback(
    (change: Partial<SessionRecapConfig>) => {
      publish({ ...(shared ?? DEFAULT_SESSION_RECAP_CONFIG), ...change })
      client.setConfig(change).catch(() => undefined)
    },
    [client]
  )
  return [config, update]
}
