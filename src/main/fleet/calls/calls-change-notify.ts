// Forca fork: tells the app windows the calls list changed. No Electron import here: the headless
// runtime reaches this file; installCallsWatcher sets the sink that forwards to the windows.
let sink: (() => void) | null = null

export function setFleetCallsChangedSink(next: (() => void) | null): void {
  sink = next
}

export function noteFleetCallsChanged<T>(result: T): T {
  try {
    sink?.()
  } catch {
    // The change is already saved.
  }
  return result
}

let configHook: (() => void) | null = null

/** The watcher re-reads the Krisp setting when this runs. */
export function setFleetCallsConfigHook(next: (() => void) | null): void {
  configHook = next
}

export function noteFleetCallsConfigChanged(): void {
  try {
    configHook?.()
  } catch {
    // The setting is already saved; the timed rescan picks it up.
  }
}
