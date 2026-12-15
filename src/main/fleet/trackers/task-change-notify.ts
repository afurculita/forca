// Forca fork: tells the app windows that tasks or goals changed (fleet/plans/work-in-forca.md, C).
// No Electron import here: upstream's runtime (which also runs headless) reaches this file.
// installFleet sets the sink that forwards the news to the app windows.
let sink: (() => void) | null = null

export function setFleetTasksChangedSink(next: (() => void) | null): void {
  sink = next
}

/** Passes a write's result through after telling the windows; a failed note never fails it. */
export function noteFleetTasksChanged<T>(result: T): T {
  try {
    sink?.()
  } catch {
    // The change is already saved.
  }
  return result
}
