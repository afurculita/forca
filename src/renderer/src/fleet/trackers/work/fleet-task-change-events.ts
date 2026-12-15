// Forca fork: tells open task views that a task changed outside them: an automatic move, an undo,
// or a change main announces from the CLI, an agent or another window (work-in-forca.md, phase C).
const listeners = new Set<() => void>()

// A change here is announced twice (here, then by main); views read tasks once for both.
const SETTLE_MS = 150
let timer: ReturnType<typeof setTimeout> | null = null
let stopMain: (() => void) | null = null

function tellListeners(): void {
  timer = null
  for (const listener of listeners) {
    listener()
  }
}

export function notifyFleetTasksChanged(): void {
  if (timer === null) {
    timer = setTimeout(tellListeners, SETTLE_MS)
  }
}

export function onFleetTasksChanged(listener: () => void): () => void {
  listeners.add(listener)
  stopMain ??= window.api?.fleet?.trackers?.onTasksChanged(notifyFleetTasksChanged) ?? null
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && stopMain) {
      stopMain()
      stopMain = null
    }
  }
}
