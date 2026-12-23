// Forca fork: the calls list, kept fresh when the store changes (a new Krisp call, an edit).
import { useCallback, useEffect, useState } from 'react'
import type { CallWithGuess } from '../../../../shared/fleet/calls/call-guess'
import { callsClient } from './calls-client'

export function useCalls(): {
  calls: CallWithGuess[] | null
  error: string | null
  reload: () => void
} {
  const [calls, setCalls] = useState<CallWithGuess[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(() => {
    callsClient
      .list()
      .then((next) => {
        setCalls(next)
        setError(null)
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)))
  }, [])
  useEffect(() => {
    reload()
    return window.api.fleet?.calls?.onChanged(reload)
  }, [reload])
  return { calls, error, reload }
}
