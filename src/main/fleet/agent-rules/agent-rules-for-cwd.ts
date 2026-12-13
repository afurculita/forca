// The rules a call meets, from the folder its agent runs in: every project's, plus the rules of
// the project that folder belongs to. A worktree finds its project through git's shared folder.
import { readFile, stat } from 'node:fs/promises'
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
import { agentRulesConfigNow, loadAgentRulesConfig } from './agent-rules-store'

const MAIN_FOLDER_CACHE_LIMIT = 200
const mainFolders = new Map<string, string | null>()

async function readText(path: string): Promise<string | null> {
  try {
    return (await readFile(path, 'utf8')).trim()
  } catch {
    return null
  }
}

/** A linked worktree's main checkout, read from its `.git` file and git's `commondir`. */
async function linkedMainFolder(gitFile: string): Promise<string | null> {
  const pointer = (await readText(gitFile))?.match(/^gitdir:\s*(.+)$/m)?.[1]?.trim()
  if (!pointer) {
    return null
  }
  const gitDir = resolve(dirname(gitFile), pointer)
  const common = await readText(join(gitDir, 'commondir'))
  const commonDir = common ? resolve(gitDir, common) : gitDir
  return basename(commonDir) === '.git' ? dirname(commonDir) : null
}

async function findMainCheckout(cwd: string): Promise<string | null> {
  for (let folder = resolve(cwd); ; folder = dirname(folder)) {
    const git = join(folder, '.git')
    const info = await stat(git).catch(() => null)
    if (info) {
      return info.isDirectory() ? folder : linkedMainFolder(git)
    }
    if (dirname(folder) === folder) {
      return null
    }
  }
}

/** The main checkout of the git repo `cwd` sits in, or null outside git (a folder workspace). */
export async function mainCheckoutFolder(cwd: string): Promise<string | null> {
  const known = mainFolders.get(cwd)
  if (known !== undefined) {
    return known
  }
  const found = await findMainCheckout(cwd)
  if (mainFolders.size >= MAIN_FOLDER_CACHE_LIMIT) {
    mainFolders.delete(mainFolders.keys().next().value ?? '')
  }
  mainFolders.set(cwd, found)
  return found
}

function needsProject(cwd: string | null, config: AgentRulesConfig): cwd is string {
  return cwd !== null && isAbsolute(cwd) && Object.keys(config.projects).length > 0
}

/** The rules for a call made in `cwd`, given its main checkout (null outside git). */
export function agentRuleSetForCwd(
  cwd: string | null,
  config: AgentRulesConfig,
  main: string | null
): AgentRuleSet {
  if (!needsProject(cwd, config)) {
    return agentRuleSetFor(config, [])
  }
  const repoIds = Object.entries(config.projects)
    .filter(
      ([, project]) =>
        isPathInsideOrEqual(project.path, cwd) ||
        (main !== null && isPathInsideOrEqual(project.path, main))
    )
    .map(([repoId]) => repoId)
  return agentRuleSetFor(config, repoIds)
}

/** The rule that answers this call on this host, or null when none does. */
export async function matchAgentRulesHere(
  request: AgentRuleRequest
): Promise<AgentRuleMatch | null> {
  const config = await loadAgentRulesConfig()
  const main = needsProject(request.cwd, config) ? await mainCheckoutFolder(request.cwd) : null
  return matchAgentRules(agentRuleSetForCwd(request.cwd, config, main), request, homedir())
}

/** Warms the rules and a folder's project, so `matchAgentRulesNow` sees both. */
export async function primeAgentRules(cwd: string | null): Promise<void> {
  const config = await loadAgentRulesConfig()
  if (needsProject(cwd, config)) {
    await mainCheckoutFolder(cwd)
  }
}

/**
 * The same answer from memory, for a caller that must reply at once (Codex's approvals). A folder
 * not looked up yet meets only rules whose project folder holds it, and is looked up for next time.
 */
export function matchAgentRulesNow(request: AgentRuleRequest): AgentRuleMatch | null {
  const config = agentRulesConfigNow()
  const cwd = request.cwd
  let main: string | null = null
  if (needsProject(cwd, config)) {
    const known = mainFolders.get(cwd)
    if (known === undefined) {
      void mainCheckoutFolder(cwd).catch(() => undefined)
    }
    main = known ?? null
  }
  return matchAgentRules(agentRuleSetForCwd(cwd, config, main), request, homedir())
}
