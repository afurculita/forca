// Forca fork: finds a free OpenCode model on this computer, from OpenCode's own live list. Phase 0
// of fleet/plans/bot-first-run.md showed these answer with no account; the list itself changes.
import { useEffect, useState } from 'react'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import type { AgentSessionModelCatalogResult } from '../../../../shared/agent-session/agent-session-wire'
import { pickFreeOpenCodeModel } from './first-bot-brains'

export type FreeOpenCodeModel =
  /** OpenCode isn't installed yet, so its list can't be read. */
  | { state: 'waiting' }
  | { state: 'reading' }
  | { state: 'found'; model: string }
  /** The list was read and has no free model, or could not be read. */
  | { state: 'none' }

const MAX_READS = 4

/** Reads OpenCode's list once `installed`; re-reads while the host is still listing. */
export function useFreeOpenCodeModel(installed: boolean): FreeOpenCodeModel {
  const [answer, setAnswer] = useState<FreeOpenCodeModel>({ state: 'waiting' })
  useEffect(() => {
    if (!installed) {
      setAnswer({ state: 'waiting' })
      return
    }
    let stale = false
    setAnswer({ state: 'reading' })
    const read = (attempt: number): void => {
      void callStructuredAgentSession<AgentSessionModelCatalogResult>(
        { kind: 'local' },
        'agentSession.modelCatalog',
        { agent: 'opencode', ...(attempt > 0 ? { waitForListing: true } : {}) }
      )
        .then((catalog) => {
          if (stale) {
            return
          }
          const unsettled = catalog.listingInProgress === true || catalog.waitExpired === true
          const model = catalog.origin === 'unknown' ? null : pickFreeOpenCodeModel(catalog.models)
          if (model) {
            setAnswer({ state: 'found', model })
          } else if ((unsettled || catalog.origin === 'unknown') && attempt + 1 < MAX_READS) {
            read(attempt + 1)
          } else {
            setAnswer({ state: 'none' })
          }
        })
        .catch(() => {
          if (!stale) {
            setAnswer({ state: 'none' })
          }
        })
    }
    read(0)
    return () => {
      stale = true
    }
  }, [installed])
  return answer
}
