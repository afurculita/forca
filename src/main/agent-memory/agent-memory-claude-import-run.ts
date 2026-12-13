// `orca memory import claude`: Claude Code's auto-memory from its default folder and Orca's own
// Claude accounts, into the inbox. A project folder joins the repo whose checkout it names.
import { readdir, readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  claudeAutoMemoryFact,
  claudeProjectFolderName
} from '../../shared/agent-memory/claude-auto-memory-import'
import type { Repo } from '../../shared/repository/repo-types'
import { getCanonicalUserDataPath } from '../persistence/loading-store/user-data-path'
import { getRepoIdFromWorktreeId, splitWorktreeId } from '../../shared/worktree/id'
import {
  agentMemoryRoot,
  type AgentMemoryScope,
  projectScope,
  youScope
} from './agent-memory-scopes'
import type { AgentMemoryService } from './agent-memory-service'

export type ClaudeImportOutcome = {
  folders: number
  queued: number
  skipped: number
  /** Claude project folders no Orca repo or worktree matched. */
  unmatched: number
}

async function names(folder: string): Promise<string[]> {
  try {
    return await readdir(folder)
  } catch {
    return []
  }
}

/** The default Claude folder plus each Orca Claude account's home. */
async function claudeConfigFolders(from: string | undefined): Promise<string[]> {
  if (from) {
    return [from]
  }
  const profiles = join(getCanonicalUserDataPath(), 'claude-profiles')
  const accounts = (await names(profiles)).map((id) => join(profiles, id, 'home'))
  return [process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), ...accounts]
}

/** Claude's folder name for each checkout Orca knows, to the repo it belongs to. */
function checkoutFolders(
  repos: readonly Repo[],
  worktreeIds: readonly string[]
): Map<string, Repo> {
  const byFolder = new Map<string, Repo>()
  for (const repo of repos) {
    byFolder.set(claudeProjectFolderName(repo.path), repo)
  }
  for (const id of worktreeIds) {
    const repo = repos.find((candidate) => candidate.id === getRepoIdFromWorktreeId(id))
    const path = splitWorktreeId(id)?.worktreePath
    if (repo && path) {
      byFolder.set(claudeProjectFolderName(path), repo)
    }
  }
  return byFolder
}

export async function importClaudeAutoMemory(
  memory: AgentMemoryService,
  known: { repos: readonly Repo[]; worktreeIds: readonly string[] },
  from: string | undefined
): Promise<ClaudeImportOutcome> {
  const root = agentMemoryRoot()
  const byFolder = checkoutFolders(known.repos, known.worktreeIds)
  const outcome: ClaudeImportOutcome = { folders: 0, queued: 0, skipped: 0, unmatched: 0 }
  for (const config of await claudeConfigFolders(from)) {
    const projects = join(config, 'projects')
    for (const folder of await names(projects)) {
      const files = await names(join(projects, folder, 'memory'))
      if (files.length === 0) {
        continue
      }
      outcome.folders += 1
      const repo = byFolder.get(folder)
      const facts: { scope: AgentMemoryScope; fact: string }[] = []
      for (const file of files) {
        const content = await readFile(join(projects, folder, 'memory', file), 'utf8').catch(
          () => ''
        )
        const found = claudeAutoMemoryFact(file, content)
        if (found?.scope === 'you') {
          facts.push({ scope: youScope(root), fact: found.fact })
        } else if (found && repo) {
          facts.push({ scope: projectScope(root, repo), fact: found.fact })
        }
      }
      outcome.unmatched += repo ? 0 : 1
      const result = await memory.importToInbox(facts, 'Claude auto-memory')
      outcome.queued += result.queued
      outcome.skipped += result.skipped
    }
  }
  return outcome
}
