// The host's one memory sync: started with the runtime, run a few seconds after each memory
// change, and between changes on a timer that waits longer while neither machine changes
// anything (5 minutes, doubling to an hour). It does nothing until the person sets a remote.
import { hostname } from 'node:os'
import { join, sep } from 'node:path'
import { gitExecFileAsync } from '../git/command-runner/git-exec-file'
import { createAgentMemoryFiles, onAgentMemoryWrite } from './agent-memory-files'
import { agentMemoryRoot } from './agent-memory-scopes'
import {
  type AgentMemorySync,
  createAgentMemorySync,
  REFLECT_HOST_FILE,
  reflectsOnThisMachine
} from './agent-memory-sync'

const AFTER_WRITE_MS = 5_000
const FIRST_SYNC_MS = 30_000
const IDLE_MS = { first: 5 * 60_000, max: 60 * 60_000 }
const GIT_TIMEOUT_MS = 60_000

const files = createAgentMemoryFiles()
let sync: AgentMemorySync | null = null

export function agentMemorySync(): AgentMemorySync {
  sync ??= createAgentMemorySync({
    root: agentMemoryRoot,
    files,
    git: async (args, cwd) =>
      (
        await gitExecFileAsync(args, {
          cwd,
          timeout: GIT_TIMEOUT_MS,
          env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
        })
      ).stdout
  })
  return sync
}

/** `https://name:token@host/x.git` as `https://host/x.git`: the token never leaves this machine. */
export function shownRemote(remote: string | null): string | null {
  return remote ? remote.replace(/^([a-z+]+:\/\/)[^@/]+@/i, '$1') : null
}

export async function agentMemorySyncStatus() {
  const state = await agentMemorySync().readState()
  const host = (await files.read(join(agentMemoryRoot(), REFLECT_HOST_FILE)))?.trim() || null
  return {
    remote: shownRemote(state.remote),
    lastSyncAt: state.lastSyncAt,
    lastError: state.lastError,
    reflectHost: host,
    reflectsHere: await reflectsOnThisMachine(files, agentMemoryRoot()),
    thisMachine: hostname()
  }
}

export const agentMemoryReflectsHere = (): Promise<boolean> =>
  reflectsOnThisMachine(files, agentMemoryRoot())

let timer: NodeJS.Timeout | null = null
let idleMs = IDLE_MS.first
let isEnabled: () => boolean = () => false

function later(ms: number): void {
  if (timer) {
    clearTimeout(timer)
  }
  timer = setTimeout(() => {
    timer = null
    void runOnce()
  }, ms)
  timer.unref?.()
}

async function runOnce(): Promise<void> {
  const remote = (await agentMemorySync().readState()).remote
  if (!isEnabled() || !remote) {
    // Off or not set up: nothing waits; the next memory change or a new remote starts it again.
    return
  }
  const { brought } = await agentMemorySync().sync()
  idleMs = brought ? IDLE_MS.first : Math.min(idleMs * 2, IDLE_MS.max)
  later(idleMs)
}

/** Syncs soon, and starts the idle timer again: after a change, or a new remote. */
export function kickAgentMemorySync(ms = AFTER_WRITE_MS): void {
  idleMs = IDLE_MS.first
  later(ms)
}

let started = false

export function startAgentMemorySync(enabled: () => boolean): void {
  if (started) {
    return
  }
  started = true
  isEnabled = enabled
  onAgentMemoryWrite((path) => {
    // The sync's own bookkeeping is not a memory change.
    // Forca fork: and the private store, outside the synced folder, never starts a sync.
    const synced = path.startsWith(`${agentMemoryRoot()}${sep}`)
    if (synced && !path.endsWith('sync.json') && !path.endsWith('reflect.json')) {
      kickAgentMemorySync()
    }
  })
  later(FIRST_SYNC_MS)
}
