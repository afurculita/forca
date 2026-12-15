// Forca fork: the composer's `/recap` reaches the recap bar of the same chat through this map, by
// session id. The bar registers its "Recap now" while it is mounted.

/** Starts a recap; returns why it cannot, or null when it started. */
export type SessionRecapNowRun = () => string | null

const runs = new Map<string, SessionRecapNowRun>()

export function registerSessionRecapNow(sessionId: string, run: SessionRecapNowRun): () => void {
  runs.set(sessionId, run)
  return () => {
    if (runs.get(sessionId) === run) {
      runs.delete(sessionId)
    }
  }
}

export function sessionRecapNowFor(sessionId: string): SessionRecapNowRun | undefined {
  return runs.get(sessionId)
}
