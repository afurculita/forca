import {
  isAgentLinkCandidate,
  type FleetPrintedUrlEvent
} from '../../../shared/fleet/browser-agent-links'

// No Electron import here: upstream's runtime (which also runs headless) reaches this file.
// installFleet sets the sink that forwards events to the app windows.

// Why a quiet period: a TUI redraws its screen, so one URL is printed many times a minute.
const REPEAT_QUIET_MS = 60_000
const MAX_REMEMBERED = 500
const lastSent = new Map<string, number>()
let sink: ((event: FleetPrintedUrlEvent) => void) | null = null

export function setFleetPrintedUrlSink(next: ((event: FleetPrintedUrlEvent) => void) | null): void {
  sink = next
}

/**
 * Called for every URL a terminal prints (from upstream's advertised-URL watcher). The renderer
 * keeps only URLs from terminals an agent runs in, so this only filters noise.
 */
export function recordFleetPrintedUrl(
  worktreeId: string,
  ptyId: string,
  url: URL,
  at: number
): void {
  if (!sink) {
    return
  }
  const href = url.href
  if (!isAgentLinkCandidate(href)) {
    return
  }
  const key = `${worktreeId}\n${href}`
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
    sink({ worktreeId, ptyId, url: href, at })
  } catch {
    // This runs inside upstream's watcher loop; a failed send must never break port detection.
  }
}
