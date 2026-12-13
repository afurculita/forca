/** Reads a saved JSON value from the renderer's localStorage; undefined when missing or broken. */
export function readLocalJson(key: string): unknown {
  try {
    const raw = globalThis.localStorage?.getItem(key)
    if (!raw) {
      return undefined
    }
    const parsed: unknown = JSON.parse(raw)
    return parsed
  } catch {
    return undefined
  }
}

export function writeLocalJson(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the change still holds for this session.
  }
}
