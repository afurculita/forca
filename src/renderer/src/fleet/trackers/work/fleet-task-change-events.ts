// Forca fork: tells open task views that a task changed outside them (an automatic move, an undo).
const listeners = new Set<() => void>()

export function notifyFleetTasksChanged(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function onFleetTasksChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
