// The agent rules this host keeps, in ~/.orca (not Electron's userData) so a headless host reads
// them too. Every check reads them, so they are served from memory; the file is looked at again
// at most every few seconds, so a hand edit applies soon after.
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'
import {
  changeAgentRulesConfig,
  normalizeAgentRulesConfig,
  type AgentRuleChange,
  type AgentRulesConfigChange
} from '../../../shared/fleet/agent-rules/agent-rules-config'
import type { AgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-types'

export const agentRulesConfigPath = (): string => join(homedir(), '.orca', 'fleet-agent-rules.json')

// Why 2 s: a check per tool call stays a memory read, and a hand edit still lands quickly.
const RECHECK_MS = 2_000

type Cached = { path: string; stamp: string; checkedAt: number; config: AgentRulesConfig }

let cached: Cached | null = null
let loading: Promise<AgentRulesConfig> | null = null
let queue: Promise<unknown> = Promise.resolve()
const listeners = new Set<(config: AgentRulesConfig) => void>()

async function stampOf(path: string): Promise<string> {
  try {
    const info = await stat(path)
    return `${info.mtimeMs}:${info.size}`
  } catch {
    return 'absent'
  }
}

async function readConfig(path: string, stamp: string): Promise<AgentRulesConfig> {
  if (stamp === 'absent') {
    return normalizeAgentRulesConfig(null)
  }
  try {
    return normalizeAgentRulesConfig(JSON.parse(await readFile(path, 'utf8')))
  } catch (error) {
    console.warn('[agent-rules] could not read the rules file', error)
    return normalizeAgentRulesConfig(null)
  }
}

async function refresh(path: string): Promise<AgentRulesConfig> {
  const stamp = await stampOf(path)
  const config =
    cached?.path === path && cached.stamp === stamp ? cached.config : await readConfig(path, stamp)
  cached = { path, stamp, checkedAt: Date.now(), config }
  return config
}

/** The rules as the file holds them; a missing or broken file has none. `fresh` skips the cache. */
export function loadAgentRulesConfig(
  path: string = agentRulesConfigPath(),
  fresh = false
): Promise<AgentRulesConfig> {
  if (!fresh && cached?.path === path && Date.now() - cached.checkedAt < RECHECK_MS) {
    return Promise.resolve(cached.config)
  }
  if (!fresh && loading) {
    return loading
  }
  const run = refresh(path).finally(() => {
    if (loading === run) {
      loading = null
    }
  })
  loading = run
  return run
}

/** The rules from memory, for a caller that can't wait; starts a read when they are stale. */
export function agentRulesConfigNow(): AgentRulesConfig {
  void loadAgentRulesConfig().catch(() => undefined)
  return cached?.config ?? normalizeAgentRulesConfig(null)
}

/** One rule added or removed; changes run one at a time, so none is lost to another. */
export function changeAgentRules(
  change: AgentRuleChange,
  path: string = agentRulesConfigPath()
): Promise<AgentRulesConfigChange> {
  const run = queue.then(async () => {
    const result = changeAgentRulesConfig(await loadAgentRulesConfig(path, true), change)
    if (result.ok) {
      await writeFileAtomic(path, `${JSON.stringify(result.config, null, 2)}\n`)
      cached = { path, stamp: await stampOf(path), checkedAt: Date.now(), config: result.config }
      for (const listener of listeners) {
        listener(result.config)
      }
    }
    return result
  })
  queue = run.catch(() => undefined)
  return run
}

/** Runs after each saved change (the Codex rules file follows the deny list). */
export function onAgentRulesChanged(listener: (config: AgentRulesConfig) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
