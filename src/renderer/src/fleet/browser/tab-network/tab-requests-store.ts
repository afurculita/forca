import { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { TabRequestSummary } from '../../../../../shared/fleet/tab-requests'

// Forca fork (LOCAL-274, LOCAL-275): which tab's Requests dialog is open, and its live list.
// Main records only while the dialog is open.

const useRequestsPrompt = create<{ browserPageId: string | null }>(() => ({
  browserPageId: null
}))

export function openTabRequests(browserPageId: string): void {
  useRequestsPrompt.setState({ browserPageId })
}

export function closeTabRequests(): void {
  useRequestsPrompt.setState({ browserPageId: null })
}

export function useTabRequestsOpen(browserPageId: string): boolean {
  return useRequestsPrompt((state) => state.browserPageId === browserPageId)
}

export type RecordingState = 'starting' | 'recording' | 'busy'

/** Records the tab's requests while mounted; main says when the list changed. Newest first. */
export function useRecordedRequests(browserPageId: string): {
  state: RecordingState
  requests: TabRequestSummary[]
} {
  const [state, setState] = useState<RecordingState>('starting')
  const [requests, setRequests] = useState<TabRequestSummary[]>([])
  useEffect(() => {
    const api = window.api.fleet?.devServer.tabNetwork.requests
    if (!api) {
      setState('busy')
      return
    }
    let stopped = false
    const refresh = (): void => {
      void api
        .list(browserPageId)
        .then((list) => {
          if (!stopped) {
            setRequests(list.toReversed())
          }
        })
        .catch(() => undefined)
    }
    void api
      .start(browserPageId)
      .then((started) => {
        if (!stopped) {
          setState(started ? 'recording' : 'busy')
          refresh()
        }
      })
      .catch(() => !stopped && setState('busy'))
    const unsubscribe = api.onChanged((changedPageId) => {
      if (changedPageId === browserPageId) {
        refresh()
      }
    })
    return () => {
      stopped = true
      unsubscribe()
      void api.stop(browserPageId).catch(() => undefined)
    }
  }, [browserPageId])
  return { state, requests }
}
