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
import { signalPosixPtyProcessGroups } from '../../pty/process-retirement/posix-pty-process-groups'
import { freezeProcessTree, thawProcessTree } from './process-tree-freeze'
import type { ChatWorkers } from './session-pause-workers'

type Entry = SessionPauseState & {
  rootPid?: number
  frozenPids?: number[]
  /** Worker chats this pause covers, and the PTY roots of worker terminals it froze. */
  workerSessions?: string[]
  workerPids?: number[]
  /** Windows only: the processes suspended under those terminals, each resumed once. */
  workerTreePids?: number[]
}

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
  const {
    rootPid: _root,
    frozenPids: _pids,
    workerTreePids: _tree,
    workerSessions,
    workerPids,
    ...state
  } = entry
  const workers = (workerSessions?.length ?? 0) + (workerPids?.length ?? 0)
  return workers > 0 ? { ...state, workers } : state
}

function ownRoot(sessionId: string): number | SessionFreezeRefusal {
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

async function pauseOne(sessionId: string, level: SessionPauseLevel, by?: string): Promise<Entry> {
  const entry: Entry = entries.get(sessionId) ?? {
    sessionId,
    level: 'hold',
    since: Date.now(),
    ...(by ? { pausedBy: by } : {})
  }
  if (level === 'freeze' && entry.level !== 'freeze') {
    const root = ownRoot(sessionId)
    if (typeof root === 'number') {
      const frozen = await freezeProcessTree(root).catch(() => [])
      if (frozen.length > 0) {
        entry.frozenPids = frozen
        entry.rootPid = root
        entry.level = 'freeze'
        delete entry.freezeRefused
      } else {
        // Windows may block the suspend step (a locked-down PowerShell); claiming frozen would lie.
        entry.freezeRefused = 'freeze-failed'
      }
    } else {
      entry.freezeRefused = root
    }
  }
  entries.set(sessionId, entry)
  return entry
}

/** Signals a worker terminal's process groups; false when they could not be proven. */
async function signalTerminal(pid: number, signal: 'SIGSTOP' | 'SIGCONT'): Promise<boolean> {
  let proven = true
  const fallback = (): void => {
    proven = false
  }
  await signalPosixPtyProcessGroups(pid, signal, fallback).catch(fallback)
  return proven
}

/** Pauses the chat's workers with it: worker chats at the same level (unless paused on their own),
 * worker terminals only when frozen, as a terminal agent has no step to hold at. */
async function pauseWorkers(entry: Entry, level: SessionPauseLevel, workers: ChatWorkers) {
  const sessions = new Set(entry.workerSessions)
  for (const worker of workers.sessions) {
    const own = entries.get(worker)
    if (!own || own.pausedBy === entry.sessionId) {
      await pauseOne(worker, level, entry.sessionId)
      sessions.add(worker)
    }
  }
  const pids = new Set(entry.workerPids)
  const tree = [...(entry.workerTreePids ?? [])]
  if (level === 'freeze') {
    for (const pid of workers.terminalPids.filter((terminal) => !pids.has(terminal))) {
      if (process.platform === 'win32') {
        const frozen = await freezeProcessTree(pid).catch(() => [])
        if (frozen.length > 0) {
          pids.add(pid)
          tree.push(...frozen)
        }
      } else if (await signalTerminal(pid, 'SIGSTOP')) {
        pids.add(pid)
      }
    }
  }
  entry.workerSessions = [...sessions]
  entry.workerPids = [...pids]
  if (tree.length > 0) {
    entry.workerTreePids = tree
  }
}

/** Hold, or freeze; freezing a held chat keeps its first pause time. `workers` are the chat's
 * Orca workers, paused with it. */
export function pauseSession(
  sessionId: string,
  level: SessionPauseLevel,
  workers: ChatWorkers = { sessions: [], terminalPids: [] }
): Promise<SessionPauseState> {
  return serialized(async () => {
    load()
    const entry = await pauseOne(sessionId, level)
    await pauseWorkers(entry, level, workers)
    await save()
    return publicState(entry)
  })
}

async function resumeOne(sessionId: string, end: 'resumed' | 'closed'): Promise<boolean> {
  const entry = entries.get(sessionId)
  if (!entry) {
    return false
  }
  if (entry.level === 'freeze' && entry.rootPid !== undefined) {
    await thawProcessTree(entry.rootPid, entry.frozenPids ?? [])
  }
  entries.delete(sessionId)
  for (const wake of waiters.get(sessionId) ?? []) {
    wake(end)
  }
  waiters.delete(sessionId)
  for (const worker of entry.workerSessions ?? []) {
    if (entries.get(worker)?.pausedBy === sessionId) {
      await resumeOne(worker, 'resumed')
    }
  }
  if (process.platform === 'win32') {
    await thawProcessTree(0, entry.workerTreePids ?? [])
  } else {
    for (const pid of entry.workerPids ?? []) {
      await signalTerminal(pid, 'SIGCONT')
    }
  }
  return true
}

/** Thaws a frozen chat and its workers, and lets held tool calls and turns go on. False when it
 * was not paused. */
export function resumeSession(
  sessionId: string,
  end: 'resumed' | 'closed' = 'resumed'
): Promise<boolean> {
  return serialized(async () => {
    load()
    const resumed = await resumeOne(sessionId, end)
    if (resumed) {
      await save()
    }
    return resumed
  })
}

/** Closing or stopping a paused chat thaws it first, so its agent can shut down cleanly; held tool
 * calls are refused, not run. */
export async function resumeSessionBeforeClose(sessionId: string): Promise<void> {
  if (isSessionPaused(sessionId)) {
    await resumeSession(sessionId, 'closed')
  }
}
