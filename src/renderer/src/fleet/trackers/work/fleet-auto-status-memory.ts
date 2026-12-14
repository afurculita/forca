// Forca fork: the "move linked tasks as work moves" switch, and which work events already moved a task.
import { jsonRecord } from '../../../../../shared/fleet/trackers/json-record'

const ENABLED_KEY = 'forca.fleetTasks.autoStatus'
const SINCE_KEY = 'forca.fleetTasks.autoStatus.since'
const HANDLED_KEY = 'forca.fleetTasks.autoStatus.handled'
const MAX_HANDLED = 4000

export function isAutoStatusEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) !== 'off'
}

export function setAutoStatusEnabled(enabled: boolean): void {
  localStorage.setItem(ENABLED_KEY, enabled ? 'on' : 'off')
}

/** When moving tasks started; workspaces made earlier are adopted as they are, not moved. */
export function autoStatusSince(): number {
  const saved = Number(localStorage.getItem(SINCE_KEY))
  if (Number.isFinite(saved) && saved > 0) {
    return saved
  }
  const now = Date.now()
  localStorage.setItem(SINCE_KEY, String(now))
  return now
}

/** Event keys already acted on (or adopted), with when; kept across restarts. */
export function readHandled(): Map<string, number> {
  try {
    const raw = jsonRecord(JSON.parse(localStorage.getItem(HANDLED_KEY) ?? '{}'))
    return new Map(
      Object.entries(raw ?? {}).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number'
      )
    )
  } catch {
    return new Map()
  }
}

export function writeHandled(handled: Map<string, number>): void {
  // Oldest first; drop the oldest when the list grows past its cap.
  const entries = [...handled.entries()].sort((a, b) => a[1] - b[1]).slice(-MAX_HANDLED)
  localStorage.setItem(HANDLED_KEY, JSON.stringify(Object.fromEntries(entries)))
}
