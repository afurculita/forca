// Keeps Codex's own rules file in step with the all-projects deny list, in every Codex home a chat
// launches with. Codex checks those rules before every command, in Full access too, and reads them
// when a session starts. Project rules stay out: one Codex home and server serve many projects.
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'
import {
  CODEX_AGENT_RULES_FILE,
  codexForbiddenRulesText
} from '../../../shared/fleet/agent-rules/codex-forbidden-rules'
import type { AgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-types'
import { primeAgentRules } from './agent-rules-for-cwd'
import { loadAgentRulesConfig, onAgentRulesChanged } from './agent-rules-store'

const homes = new Set<string>()
let following = false

async function writeHome(codexHome: string, config: AgentRulesConfig): Promise<void> {
  try {
    // A home this host can't see (a WSL or remote path) is left alone, never created.
    if (!(await stat(codexHome).catch(() => null))?.isDirectory()) {
      return
    }
    const path = join(codexHome, 'rules', CODEX_AGENT_RULES_FILE)
    const text = codexForbiddenRulesText(config.all.deny)
    if (text === null) {
      await rm(path, { force: true })
    } else if ((await readFile(path, 'utf8').catch(() => null)) !== text) {
      await mkdir(dirname(path), { recursive: true })
      await writeFileAtomic(path, text)
    }
  } catch (error) {
    console.warn('[agent-rules] could not write the Codex rules file', error)
  }
}

/**
 * Before a Codex chat starts: writes the rules file into its Codex home and keeps it current, and
 * warms the rules for its folder, since Codex's approvals are answered from memory.
 */
export async function prepareCodexAgentRules(codexHome: string, cwd: string | null): Promise<void> {
  if (!following) {
    following = true
    onAgentRulesChanged((config) => {
      for (const home of homes) {
        void writeHome(home, config)
      }
    })
  }
  homes.add(codexHome)
  try {
    await primeAgentRules(cwd)
    await writeHome(codexHome, await loadAgentRulesConfig())
  } catch (error) {
    console.warn('[agent-rules] could not prepare Codex rules', error)
  }
}
