import { useSyncExternalStore } from 'react'
import type { FleetPageErrorCounts } from '../../../../../shared/fleet/page-errors'
import { registerFleetElementSource } from '../element-source/element-source-open'
import { installPageCheckObserver } from '../page-check/page-check-observer'

// Forca fork (LOCAL-262): error counts per browser page, sent by main (src/main/fleet/browser/page-errors.ts).

type Counts = { console: number; requests: number }

const byPageId = new Map<string, Counts>()
const listeners = new Set<() => void>()

function apply(event: FleetPageErrorCounts): void {
  if (event.console === 0 && event.requests === 0) {
    byPageId.delete(event.browserPageId)
  } else {
    byPageId.set(event.browserPageId, { console: event.console, requests: event.requests })
  }
  for (const listener of listeners) {
    listener()
  }
}

/**
 * Listens for counts from main. Called once when the window starts. Also starts the other
 * local-page listeners, Option+click to open an element's source (LOCAL-267) and the page check
 * after agent edits (LOCAL-268), so the upstream bridge keeps a single fork line for all.
 */
export function registerFleetPageErrors(): () => void {
  const api = window.api.fleet?.pageErrors
  if (!api) {
    return () => {}
  }
  void api.list().then((all) => all.forEach(apply))
  const stopSource = registerFleetElementSource()
  const stopCheck = installPageCheckObserver()
  const stopCounts = api.onChanged(apply)
  return () => {
    stopCounts()
    stopSource()
    stopCheck()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Sum of the counts over `pageIds`, as `console,requests`: a string keeps the snapshot stable. */
function totalsKey(pageIds: readonly string[]): string {
  let consoleErrors = 0
  let requests = 0
  for (const id of pageIds) {
    const counts = byPageId.get(id)
    consoleErrors += counts?.console ?? 0
    requests += counts?.requests ?? 0
  }
  return `${consoleErrors},${requests}`
}

export function usePageErrorTotals(pageIds: readonly string[]): Counts {
  const key = useSyncExternalStore(subscribe, () => totalsKey(pageIds))
  const [consoleErrors = 0, requests = 0] = key.split(',').map(Number)
  return { console: consoleErrors, requests }
}

/** The first of `pageIds` with any error, for opening its DevTools. */
export function firstPageWithErrors(pageIds: readonly string[]): string | null {
  return pageIds.find((id) => byPageId.has(id)) ?? null
}
