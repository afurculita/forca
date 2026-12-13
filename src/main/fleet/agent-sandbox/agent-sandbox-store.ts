// Forca fork: the agent sandbox switch and one-time passes this host keeps
// (fleet/plans/agent-rules-sandbox.md, phase 2). In ~/.orca like the agent rules, so the app and
// the terminal daemon (which starts most chat agents) read the same file. Launches can't wait, so
// they read it from memory; a watch and a short recheck keep that copy fresh.
import { watch, type FSWatcher } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'

export type AgentSandboxSettings = {
  enabled: boolean
  /** Chats whose next agent start runs outside the sandbox once, by session id, until a time. */
  passes: Record<string, number>
}

export const agentSandboxSettingsPath = (): string =>
  join(homedir(), '.orca', 'fleet-agent-sandbox.json')

const RECHECK_MS = 1_000
/** A pass nobody used expires, so an old click never unsandboxes a later start. */
export const AGENT_SANDBOX_PASS_MS = 10 * 60_000

const OFF: AgentSandboxSettings = { enabled: false, passes: {} }

let cached: { stamp: string; checkedAt: number; settings: AgentSandboxSettings } | null = null
let loading: Promise<AgentSandboxSettings> | null = null
let queue: Promise<unknown> = Promise.resolve()
let watcher: FSWatcher | null = null

export function normalizeAgentSandboxSettings(
  raw: unknown,
  now = Date.now()
): AgentSandboxSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return OFF
  }
  const source = Object.fromEntries(Object.entries(raw))
  const passes: Record<string, number> = {}
  const rawPasses = source.passes
  if (typeof rawPasses === 'object' && rawPasses !== null && !Array.isArray(rawPasses)) {
    for (const [id, until] of Object.entries(rawPasses)) {
      if (typeof until === 'number' && until > now) {
        passes[id] = until
      }
    }
  }
  return { enabled: source.enabled === true, passes }
}

async function stampOf(path: string): Promise<string> {
  try {
    const info = await stat(path)
    return `${info.mtimeMs}:${info.size}`
  } catch {
    return 'absent'
  }
}

async function refresh(): Promise<AgentSandboxSettings> {
  const path = agentSandboxSettingsPath()
  const stamp = await stampOf(path)
  let settings = cached?.stamp === stamp ? cached.settings : OFF
  if (cached?.stamp !== stamp && stamp !== 'absent') {
    try {
      settings = normalizeAgentSandboxSettings(JSON.parse(await readFile(path, 'utf8')))
    } catch (error) {
      console.warn('[agent-sandbox] could not read the sandbox settings', error)
    }
  }
  cached = { stamp, checkedAt: Date.now(), settings }
  return settings
}

function watchSettings(): void {
  if (watcher) {
    return
  }
  const path = agentSandboxSettingsPath()
  try {
    watcher = watch(dirname(path), { persistent: false }, (_event, name) => {
      if (name === null || name.toString() === basename(path)) {
        void loadAgentSandboxSettings(true)
      }
    })
    watcher.on('error', () => {
      watcher?.close()
      watcher = null
    })
  } catch {
    // No ~/.orca yet: the recheck on each read still finds the file once it exists.
  }
}

export function loadAgentSandboxSettings(fresh = false): Promise<AgentSandboxSettings> {
  watchSettings()
  if (!fresh && cached && Date.now() - cached.checkedAt < RECHECK_MS) {
    return Promise.resolve(cached.settings)
  }
  if (!fresh && loading) {
    return loading
  }
  const run = refresh().finally(() => {
    if (loading === run) {
      loading = null
    }
  })
  loading = run
  return run
}

/** The settings from memory, for a launch that can't wait; starts a read when they are stale. */
export function agentSandboxSettingsNow(): AgentSandboxSettings {
  void loadAgentSandboxSettings().catch(() => undefined)
  return cached?.settings ?? OFF
}

function update(
  change: (settings: AgentSandboxSettings) => AgentSandboxSettings
): Promise<AgentSandboxSettings> {
  const run = queue.then(async () => {
    const next = change(await loadAgentSandboxSettings(true))
    await writeFileAtomic(agentSandboxSettingsPath(), `${JSON.stringify(next, null, 2)}\n`)
    return loadAgentSandboxSettings(true)
  })
  queue = run.catch(() => undefined)
  return run
}

export function setAgentSandboxEnabled(enabled: boolean): Promise<AgentSandboxSettings> {
  return update((settings) => ({ ...settings, enabled }))
}

/** The chat's next agent start runs outside the sandbox, once. */
export function grantAgentSandboxPass(sessionId: string): Promise<AgentSandboxSettings> {
  return update((settings) => ({
    ...settings,
    passes: { ...settings.passes, [sessionId]: Date.now() + AGENT_SANDBOX_PASS_MS }
  }))
}

/** True when the chat holds a pass; the pass is spent at once (in memory) and then on disk. */
export function takeAgentSandboxPass(sessionId: string | undefined): boolean {
  const settings = agentSandboxSettingsNow()
  if (!sessionId || !((settings.passes[sessionId] ?? 0) > Date.now())) {
    return false
  }
  const { [sessionId]: _spent, ...passes } = settings.passes
  if (cached) {
    cached = { ...cached, settings: { ...settings, passes } }
  }
  void update((current) => {
    const { [sessionId]: _gone, ...rest } = current.passes
    return { ...current, passes: rest }
  }).catch((error: unknown) => console.warn('[agent-sandbox] could not spend a pass', error))
  return true
}
