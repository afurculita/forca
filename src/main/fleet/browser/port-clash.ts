import type { FleetPortClashEvent } from '../../../shared/fleet/dev-server'
import { findPortClash, mayHoldPortClash } from './port-clash-parse'

// Forca fork (LOCAL-260). No Electron import here: upstream's runtime (which also runs headless)
// reaches this file through its advertised-URL watcher. dev-server-info.ts sets the sink.

// Node prints EADDRINUSE several times for one failure (message, then its error object) in one
// burst; a quick retry by hand a second later is a new failure.
const REPEAT_QUIET_MS = 750
const MAX_REMEMBERED = 200
const lastSent = new Map<string, number>()
let sink: ((event: FleetPortClashEvent) => void) | null = null

export function setFleetPortClashSink(next: ((event: FleetPortClashEvent) => void) | null): void {
  sink = next
}

/** Called for every chunk a workspace terminal prints. Sends one event per failed start. */
export function recordFleetPortClash(worktreeId: string, ptyId: string, chunk: string): void {
  if (!sink || !mayHoldPortClash(chunk)) {
    return
  }
  const port = findPortClash(chunk)
  if (port === null) {
    return
  }
  const at = Date.now()
  const key = `${ptyId}\n${port}`
  const previous = lastSent.get(key)
  if (previous !== undefined && at - previous < REPEAT_QUIET_MS) {
    return
  }
  lastSent.delete(key)
  lastSent.set(key, at)
  while (lastSent.size > MAX_REMEMBERED) {
    const oldest = lastSent.keys().next().value
    if (oldest === undefined) {
      break
    }
    lastSent.delete(oldest)
  }
  try {
    sink({ worktreeId, ptyId, port, at })
  } catch {
    // This runs inside upstream's watcher loop; a failed send must never break port detection.
  }
}
