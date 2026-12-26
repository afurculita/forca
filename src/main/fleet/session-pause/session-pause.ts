// Forca fork: pause and resume a chat (fleet/plans/pause-session.md). Kept in ~/.orca so a frozen
// chat can still be resumed after Forca restarts: its processes stay frozen meanwhile.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type {
  SessionFreezeRefusal,
  SessionPauseLevel,
  SessionPauseState
} from '../../../shared/fleet/session-pause/session-pause-types'
import { listAgentProcessRoots } from '../../memory/agent-process-registry'
import { writeFileAtomic } from '../trackers/atomic-write'
import { freezeProcessTree, thawProcessTree } from './process-tree-freeze'

type Entry = SessionPauseState & { rootPid?: number; frozenPids?: number[] }

const entries = new Map<string, Entry>()
/** How a held wait ended: resumed, closed (the chat is stopping) or aborted by its caller. */
export type SessionHoldEnd = 'resumed' | 'closed' | 'aborted' | 'not-held'

const waiters = new Map<string, Set<(end: SessionHoldEnd) => void>>()
let loaded = false
let queue: Promise<unknown> = Promise.resolve()

const storePath = (): string => join(homedir(), '.orca', 'fleet-session-pause.json')

function isEntry(value: unknown): value is Entry {
  const entry = value as Entry
  return (
    typeof entry?.sessionId === 'string' &&
    (entry.level === 'hold' || entry.level === 'freeze') &&
    typeof entry.since === 'number'
  )
}

function load(): void {
  if (loaded) {
    return
  }
  loaded = true
  try {
    const parsed: unknown = JSON.parse(readFileSync(storePath(), 'utf8'))
    for (const entry of Array.isArray(parsed) ? parsed : []) {
      if (isEntry(entry)) {
        entries.set(entry.sessionId, entry)
      }
    }
  } catch {
    // No file yet, or a broken one: nothing is paused.
  }
}

function save(): Promise<void> {
  return writeFileAtomic(storePath(), JSON.stringify([...entries.values()])).catch(() => undefined)
}

function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.catch(() => undefined)
  return run
}

function publicState(entry: Entry): SessionPauseState {
  const { rootPid: _root, frozenPids: _pids, ...state } = entry
  return state
}

function ownRoot(sessionId: string): number | SessionFreezeRefusal {
  if (process.platform === 'win32') {
    return 'unsupported-platform'
  }
  const root = listAgentProcessRoots().find((entry) => entry.agentSessionId === sessionId)
  return root?.pid ?? 'no-own-process'
}

export function readSessionPause(sessionId: string): SessionPauseState | null {
  load()
  const entry = entries.get(sessionId)
  return entry ? publicState(entry) : null
}

export function isSessionPaused(sessionId: string): boolean {
  load()
  return entries.has(sessionId)
}

/** Waits while the chat is paused; at once when it is not. */
export function waitWhileSessionHeld(
  sessionId: string,
  signal?: AbortSignal
): Promise<SessionHoldEnd> {
  if (!isSessionPaused(sessionId)) {
    return Promise.resolve('not-held')
  }
  if (signal?.aborted) {
    return Promise.resolve('aborted')
  }
  return new Promise((resolve) => {
    const set = waiters.get(sessionId) ?? new Set()
    waiters.set(sessionId, set)
    const aborted = (): void => done('aborted')
    const done = (end: SessionHoldEnd): void => {
      set.delete(done)
      signal?.removeEventListener('abort', aborted)
      resolve(end)
    }
    set.add(done)
    signal?.addEventListener('abort', aborted, { once: true })
  })
}

/** Hold, or freeze; freezing a held chat keeps its first pause time. */
export function pauseSession(
  sessionId: string,
  level: SessionPauseLevel
): Promise<SessionPauseState> {
  return serialized(async () => {
    load()
    const entry: Entry = entries.get(sessionId) ?? { sessionId, level: 'hold', since: Date.now() }
    if (level === 'freeze' && entry.level !== 'freeze') {
      const root = ownRoot(sessionId)
      if (typeof root === 'number') {
        entry.frozenPids = await freezeProcessTree(root)
        entry.rootPid = root
        entry.level = 'freeze'
        delete entry.freezeRefused
      } else {
        entry.freezeRefused = root
      }
    }
    entries.set(sessionId, entry)
    await save()
    return publicState(entry)
  })
}

/** Thaws a frozen chat and lets held tool calls and turns go on. False when it was not paused. */
export function resumeSession(
  sessionId: string,
  end: 'resumed' | 'closed' = 'resumed'
): Promise<boolean> {
  return serialized(async () => {
    load()
    const entry = entries.get(sessionId)
    if (!entry) {
      return false
    }
    if (entry.level === 'freeze' && entry.rootPid !== undefined) {
      await thawProcessTree(entry.rootPid, entry.frozenPids ?? [])
    }
    entries.delete(sessionId)
    await save()
    for (const wake of waiters.get(sessionId) ?? []) {
      wake(end)
    }
    waiters.delete(sessionId)
    return true
  })
}

/** Closing or stopping a paused chat thaws it first, so its agent can shut down cleanly; held tool
 * calls are refused, not run. */
export async function resumeSessionBeforeClose(sessionId: string): Promise<void> {
  if (isSessionPaused(sessionId)) {
    await resumeSession(sessionId, 'closed')
  }
}
