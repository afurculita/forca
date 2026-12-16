import { useSyncExternalStore } from 'react'

// Forca fork (LOCAL-256): what last ran on each local port, so a page whose server stopped can say
// what to start and start it again. Saved in this window's localStorage; small and per port.

export type RememberedDevServer = {
  port: number
  worktreeId: string
  worktreeName: string
  kind: string
  /** As a person would type it, e.g. `pnpm dev`. */
  command: string
  cwd: string | null
  ptyId: string | null
}

const STORAGE_KEY = 'forca.devServers.v1'
const MAX_REMEMBERED = 50
const listeners = new Set<() => void>()
let cache: Record<string, RememberedDevServer> | null = null

function isRemembered(value: unknown): value is RememberedDevServer {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const entry: Partial<Record<keyof RememberedDevServer, unknown>> = value
  return (
    typeof entry.port === 'number' &&
    typeof entry.worktreeId === 'string' &&
    typeof entry.command === 'string'
  )
}

function read(): Record<string, RememberedDevServer> {
  if (cache) {
    return cache
  }
  const next: Record<string, RememberedDevServer> = {}
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof parsed === 'object' && parsed !== null) {
      for (const value of Object.values(parsed)) {
        if (isRemembered(value)) {
          next[String(value.port)] = value
        }
      }
    }
  } catch {
    // A broken entry starts the memory over; nothing else depends on it.
  }
  cache = next
  return next
}

export function rememberDevServer(entry: RememberedDevServer): void {
  const current = read()
  const previous = current[String(entry.port)]
  if (previous && JSON.stringify(previous) === JSON.stringify(entry)) {
    return
  }
  const others = Object.values(current).filter((value) => value.port !== entry.port)
  const kept = [...others.slice(-(MAX_REMEMBERED - 1)), entry]
  cache = Object.fromEntries(kept.map((value) => [String(value.port), value]))
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch {
    // Storage full or blocked: the memory still works until the window closes.
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useRememberedDevServer(port: number | null): RememberedDevServer | null {
  return useSyncExternalStore(subscribe, () =>
    port === null ? null : (read()[String(port)] ?? null)
  )
}

/** What last ran in a workspace, on any port: for a stable name whose server stopped (LOCAL-258). */
export function useRememberedDevServerForWorktree(
  worktreeId: string | null
): RememberedDevServer | null {
  return useSyncExternalStore(subscribe, () => {
    if (worktreeId === null) {
      return null
    }
    // Keys are port numbers, so with two servers the lower port wins, like the proxy's choice.
    return Object.values(read()).find((entry) => entry.worktreeId === worktreeId) ?? null
  })
}
