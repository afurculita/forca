// The rules a call meets, from the folder its agent runs in: every project's, plus the rules of
// the project that folder belongs to. A worktree finds its project through git's shared folder.
import { readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import { isPathInsideOrEqual } from '../../../shared/file-access/cross-platform-path'
import { agentRuleSetFor } from '../../../shared/fleet/agent-rules/agent-rules-config'
import { matchAgentRules } from '../../../shared/fleet/agent-rules/agent-rules-match'
import type {
  AgentRuleMatch,
  AgentRuleRequest,
  AgentRuleSet,
  AgentRulesConfig
} from '../../../shared/fleet/agent-rules/agent-rules-types'
import { readAgentRulesConfig } from './agent-rules-store'

const MAIN_FOLDER_CACHE_LIMIT = 200
const mainFolders = new Map<string, string | null>()

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8').trim()
  } catch {
    return null
  }
}

/** A linked worktree's main checkout, read from its `.git` file and git's `commondir`. */
function linkedMainFolder(gitFile: string): string | null {
  const pointer = readText(gitFile)
    ?.match(/^gitdir:\s*(.+)$/m)?.[1]
    ?.trim()
  if (!pointer) {
    return null
  }
  const gitDir = resolve(dirname(gitFile), pointer)
  const common = readText(join(gitDir, 'commondir'))
  const commonDir = common ? resolve(gitDir, common) : gitDir
  return basename(commonDir) === '.git' ? dirname(commonDir) : null
}

/** The main checkout of the git repo `cwd` sits in, or null outside git (a folder workspace). */
export function mainCheckoutFolder(cwd: string): string | null {
  if (mainFolders.has(cwd)) {
    return mainFolders.get(cwd) ?? null
  }
  let found: string | null = null
  for (let folder = resolve(cwd); ; folder = dirname(folder)) {
    const git = join(folder, '.git')
    try {
      const stat = statSync(git)
      found = stat.isDirectory() ? folder : linkedMainFolder(git)
      break
    } catch {
      // No .git here; look one folder up.
    }
    if (dirname(folder) === folder) {
      break
    }
  }
  if (mainFolders.size >= MAIN_FOLDER_CACHE_LIMIT) {
    mainFolders.delete(mainFolders.keys().next().value ?? '')
  }
  mainFolders.set(cwd, found)
  return found
}

/** The rules for a call made in `cwd`; a call with no known folder meets every project's only. */
export function agentRuleSetForCwd(
  cwd: string | null,
  config: AgentRulesConfig = readAgentRulesConfig()
): AgentRuleSet {
  const projects = Object.entries(config.projects)
  if (!cwd || !isAbsolute(cwd) || projects.length === 0) {
    return agentRuleSetFor(config, [])
  }
  const main = mainCheckoutFolder(cwd)
  const repoIds = projects
    .filter(
      ([, project]) =>
        isPathInsideOrEqual(project.path, cwd) ||
        (main !== null && isPathInsideOrEqual(project.path, main))
    )
    .map(([repoId]) => repoId)
  return agentRuleSetFor(config, repoIds)
}

/** The rule that answers this call on this host, or null when none does. */
export function matchAgentRulesHere(request: AgentRuleRequest): AgentRuleMatch | null {
  return matchAgentRules(agentRuleSetForCwd(request.cwd), request, homedir())
}
