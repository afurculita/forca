// Forca fork: a project's memory lives in its own repo, as `<knowledge folder>/MEMORY.md`
// (docs/knowledge/MEMORY.md by default), whenever the repo is on this machine. Orca writes the
// file in the repo's main folder, so every worktree and chat shares one copy, and never commits
// it. A project whose repo is not here keeps its memory in ~/.orca/memory, as before.
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rename } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { AGENT_MEMORY_SEED } from '../../shared/agent-memory/agent-memory-facts'
import {
  DEFAULT_PROJECT_KNOWLEDGE_FOLDER,
  isSafeKnowledgeFolder,
  normalKnowledgeFolder
} from '../../shared/agent-memory/agent-memory-project-knowledge'
import { type AgentMemoryFiles, announceAgentMemoryWrite } from './agent-memory-files'
import type { AgentMemoryScope } from './agent-memory-scopes'

export const PROJECT_MEMORY_FILE = 'MEMORY.md'
/** What the old copy in ~/.orca/memory is renamed to once its lines are in the repo. */
export const MOVED_PROJECT_MEMORY_FILE = 'MEMORY.moved-to-repo.md'

// Each project's repo folder on this machine, by memory slug, for scopes made from a key alone.
const repoBySlug = new Map<string, string>()

export function noteAgentMemoryRepo(slug: string, path: string): void {
  const known = repoBySlug.get(slug)
  if (!known || (known !== path && !existsSync(known))) {
    repoBySlug.set(slug, path)
  }
}

/** The knowledge folder a project uses, read from its setting in the memory folder. */
export function knowledgeFolderOf(scopeFolder: string): string {
  let saved = ''
  try {
    saved =
      readFileSync(join(scopeFolder, 'knowledge-folder'), 'utf8')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean) ?? ''
  } catch {
    saved = ''
  }
  return saved && isSafeKnowledgeFolder(saved)
    ? normalKnowledgeFolder(saved)
    : DEFAULT_PROJECT_KNOWLEDGE_FOLDER
}

/** The repo folder a project scope's memory lives in, or null when the repo is not here. */
export function repoOfAgentMemoryScope(scope: AgentMemoryScope): string | null {
  if (scope.kind !== 'project') {
    return null
  }
  const repo = [scope.repoPath, repoBySlug.get(scope.slug)].find(
    (path): path is string => typeof path === 'string' && path !== '' && existsSync(path)
  )
  return repo ?? null
}

/** The project's MEMORY.md in its repo, or null when it stays in ~/.orca/memory. */
export function repoMemoryFile(scope: AgentMemoryScope): string | null {
  const repo = repoOfAgentMemoryScope(scope)
  return repo ? resolve(repo, knowledgeFolderOf(scope.folder), PROJECT_MEMORY_FILE) : null
}

const factLines = (text: string): string[] =>
  text.split(/\r?\n/).filter((line) => line.startsWith('- '))

/**
 * Moves a project's memory from ~/.orca/memory into its repo: the repo file gains every fact it
 * lacks, and the old file is renamed, so a sync from another machine that still writes there is
 * moved again next time. True when something moved.
 */
export async function moveProjectMemoryIntoRepo(
  files: AgentMemoryFiles,
  scope: AgentMemoryScope
): Promise<boolean> {
  const target = repoMemoryFile(scope)
  const home = join(scope.folder, PROJECT_MEMORY_FILE)
  const text = target ? await readFile(home, 'utf8').catch(() => null) : null
  if (!target || text === null) {
    return false
  }
  await files.update(target, AGENT_MEMORY_SEED, (before) => {
    const have = new Set(factLines(before))
    const missing = factLines(text).filter((line) => !have.has(line))
    if (missing.length === 0) {
      return { text: before, result: undefined }
    }
    return { text: `${before.replace(/\n*$/, '\n')}${missing.join('\n')}\n`, result: undefined }
  })
  await rename(home, join(scope.folder, MOVED_PROJECT_MEMORY_FILE))
  announceAgentMemoryWrite(home)
  return true
}

/** When the knowledge folder changes, the memory file goes along with it. */
export async function moveRepoMemoryFile(from: string, to: string): Promise<void> {
  if (from === to || !existsSync(from) || existsSync(to)) {
    return
  }
  await mkdir(dirname(to), { recursive: true })
  await rename(from, to)
}
