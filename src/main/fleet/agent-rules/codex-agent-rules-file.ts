// Keeps Codex's own rules file in step with the all-projects deny list, in every Codex home a chat
// launches with. Codex checks those rules before every command, in Full access too, and reads them
// when a session starts. Project rules stay out: one Codex home and server serve many projects.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { writeFileAtomically } from '../../filesystem/atomic-file-publication'
import {
  CODEX_AGENT_RULES_FILE,
  codexForbiddenRulesText
} from '../../../shared/fleet/agent-rules/codex-forbidden-rules'
import type { AgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-types'
import { onAgentRulesChanged, readAgentRulesConfig } from './agent-rules-store'

const homes = new Set<string>()
let following = false

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function writeHome(codexHome: string, config: AgentRulesConfig): void {
  // A home this host can't see (a WSL or remote path) is left alone, never created.
  if (!existsSync(codexHome)) {
    return
  }
  const path = join(codexHome, 'rules', CODEX_AGENT_RULES_FILE)
  const text = codexForbiddenRulesText(config.all.deny)
  try {
    if (text === null) {
      rmSync(path, { force: true })
    } else if (readText(path) !== text) {
      mkdirSync(dirname(path), { recursive: true })
      writeFileAtomically(path, text)
    }
  } catch (error) {
    console.warn('[agent-rules] could not write the Codex rules file', error)
  }
}

/** Writes the rules file into a Codex home before a chat launches with it, and keeps it current. */
export function writeCodexAgentRulesFile(codexHome: string): void {
  if (!following) {
    following = true
    onAgentRulesChanged((config) => {
      for (const home of homes) {
        writeHome(home, config)
      }
    })
  }
  homes.add(codexHome)
  writeHome(codexHome, readAgentRulesConfig())
}
