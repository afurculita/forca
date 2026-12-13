import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from './local-json'
import { fleetProjectScopeKey } from './new-tab-scope'
import { parseVisitLog, recordVisit, type FleetVisitLog } from './visit-log-model'

// No app-store import here: upstream's history action calls this from inside the store.
const STORAGE_KEY = 'forca.browserNewTab.visits.v1'

type VisitLogState = { log: FleetVisitLog }

export const useFleetVisitLog = create<VisitLogState>(() => ({
  log: parseVisitLog(readLocalJson(STORAGE_KEY))
}))

let saveTimer: ReturnType<typeof setTimeout> | null = null

/**
 * Counts one visit to `normalizedUrl` for the active workspace's project. Called where upstream
 * records a history visit; the visible tab belongs to the active workspace.
 */
export function recordFleetProjectVisit(
  activeWorktreeId: string | null | undefined,
  normalizedUrl: string
): void {
  const scope = fleetProjectScopeKey(activeWorktreeId)
  if (!scope) {
    return
  }
  useFleetVisitLog.setState((state) => ({
    log: recordVisit(state.log, scope, normalizedUrl, Date.now())
  }))
  if (saveTimer === null) {
    saveTimer = setTimeout(() => {
      saveTimer = null
      writeLocalJson(STORAGE_KEY, useFleetVisitLog.getState().log)
    }, 2000)
  }
}
