// Everything Settings → Memory shows: each scope's whole MEMORY.md, You first, then every project
// that has a memory folder, named after the repo Orca knows for it.
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import type { Repo } from '../../shared/repository/repo-types'
import { agentMemoryFile } from './agent-memory-history'
import { repoMemoryFile, repoOfAgentMemoryScope } from './agent-memory-repo-memory'
import {
  type AgentMemoryScope,
  agentMemoryRoot,
  projectScope,
  projectSlug,
  scopeOfKey,
  youScope
} from './agent-memory-scopes'

import type { AgentMemoryScopeView } from '../../shared/agent-memory/agent-memory-overview-types'

/** The scope a key names, labeled by its repo when Orca knows it. */
export function agentMemoryScopeOfKey(
  repos: readonly Repo[],
  key: string
): AgentMemoryScope | null {
  const root = agentMemoryRoot()
  const scope = scopeOfKey(root, key)
  const repo =
    scope?.kind === 'project'
      ? repos.find((candidate) => projectSlug(candidate) === scope.slug)
      : undefined
  return repo ? projectScope(root, repo) : scope
}

/** The project's MEMORY.md as a path inside its repo, for the page to show. */
function repoFileOf(scope: AgentMemoryScope): string | null {
  const repo = repoOfAgentMemoryScope(scope)
  const file = repoMemoryFile(scope)
  return repo && file ? relative(repo, file).split(sep).join('/') : null
}

async function projectFolders(root: string): Promise<string[]> {
  try {
    const entries = await readdir(join(root, 'projects'), { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  } catch {
    return []
  }
}

export async function agentMemoryOverview(repos: readonly Repo[]): Promise<AgentMemoryScopeView[]> {
  const root = agentMemoryRoot()
  const bySlug = new Map(repos.map((repo) => [projectSlug(repo), repo]))
  // Forca fork: a repo here whose memory is only in the repo has no folder in ~/.orca/memory.
  const slugs = new Set(await projectFolders(root))
  for (const [slug, repo] of bySlug) {
    if (!slugs.has(slug) && existsSync(agentMemoryFile(projectScope(root, repo)))) {
      slugs.add(slug)
    }
  }
  const projects = [...slugs].flatMap((slug): AgentMemoryScope[] => {
    const repo = bySlug.get(slug)
    const scope = repo ? projectScope(root, repo) : scopeOfKey(root, `project:${slug}`)
    return scope ? [scope] : []
  })
  projects.sort((a, b) => a.label.localeCompare(b.label))
  return Promise.all(
    [youScope(root), ...projects].map(async (scope) => ({
      key: scope.key,
      label: scope.label,
      text: await readFile(agentMemoryFile(scope), 'utf8').catch(() => ''),
      repoFile: repoFileOf(scope)
    }))
  )
}
