// Forca fork: search what was said in calls, from the Calls page (fleet/plans/calls.md, phase 3).
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { formatCallTime } from '../../../../shared/fleet/calls/call-types'
import type { CallSearchHit } from '../../../../shared/fleet/calls/call-find-types'
import { callsClient } from './calls-client'
import { openCallsPage } from './calls-page-store'

const WAIT_MS = 250

function hitKey(hit: CallSearchHit): string {
  return `${hit.callId}:${hit.startMs ?? hit.snippet}`
}

export function CallSearchResults({ query }: { query: string }): React.JSX.Element {
  const t = useTranslate()
  const [hits, setHits] = useState<CallSearchHit[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    const timer = window.setTimeout(() => {
      callsClient
        .search(query)
        .then((next) => {
          if (current) {
            setHits(next)
            setError(null)
          }
        })
        .catch((cause: unknown) => {
          if (current) {
            setError(cause instanceof Error ? cause.message : String(cause))
          }
        })
    }, WAIT_MS)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [query])

  if (error) {
    return <p className="px-3 text-sm text-destructive">{error}</p>
  }
  if (hits === null) {
    return <div />
  }
  if (hits.length === 0) {
    return (
      <p className="px-3 py-2 text-sm text-muted-foreground">
        {t('fleet.calls.search.none', 'No call says that.')}
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-0.5" data-testid="fleet-calls-search-results">
      {hits.map((hit) => (
        <li key={hitKey(hit)}>
          <button
            type="button"
            onClick={() => openCallsPage(hit.callId, hit.startMs)}
            className="flex w-full flex-col gap-0.5 rounded-md px-3 py-2 text-left hover:bg-accent/60"
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="truncate">{hit.title}</span>
              {hit.startMs === null ? null : <span>· {formatCallTime(hit.startMs)}</span>}
            </span>
            <span className="line-clamp-3 text-sm">
              {hit.speaker ? <span className="text-muted-foreground">{hit.speaker}: </span> : null}
              {hit.snippet}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
