// The agent rules this host keeps, in ~/.orca (not Electron's userData) so a headless host reads
// them too. Every check reads them, so a read is served from memory until the file changes.
import { readFileSync, statSync } from 'node:fs'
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

let cached: { stamp: string; config: AgentRulesConfig } | null = null
let queue: Promise<unknown> = Promise.resolve()
const listeners = new Set<(config: AgentRulesConfig) => void>()

function stampOf(path: string): string {
  try {
    const stat = statSync(path)
    return `${stat.mtimeMs}:${stat.size}`
  } catch {
    return 'absent'
  }
}

/** The rules as the file holds them now; a missing or broken file has none. */
export function readAgentRulesConfig(path: string = agentRulesConfigPath()): AgentRulesConfig {
  const stamp = stampOf(path)
  if (cached?.stamp === stamp) {
    return cached.config
  }
  let config = normalizeAgentRulesConfig(null)
  if (stamp !== 'absent') {
    try {
      config = normalizeAgentRulesConfig(JSON.parse(readFileSync(path, 'utf8')))
    } catch (error) {
      console.warn('[agent-rules] could not read the rules file', error)
    }
  }
  cached = { stamp, config }
  return config
}

/** One rule added or removed; changes run one at a time, so none is lost to another. */
export function changeAgentRules(
  change: AgentRuleChange,
  path: string = agentRulesConfigPath()
): Promise<AgentRulesConfigChange> {
  const run = queue.then(async () => {
    const result = changeAgentRulesConfig(readAgentRulesConfig(path), change)
    if (result.ok) {
      await writeFileAtomic(path, `${JSON.stringify(result.config, null, 2)}\n`)
      cached = { stamp: stampOf(path), config: result.config }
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
