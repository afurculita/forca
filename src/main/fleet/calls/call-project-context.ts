// Forca fork: what the extract and apply steps need to know about the call's project: its open
// Local tasks and its knowledge base (fleet/plans/calls.md, phase 2).
import type { Repo } from '../../../shared/repository/repo-types'
import { agentMemoryRoot, projectScope } from '../../agent-memory/agent-memory-scopes'
import { agentMemoryProjectKnowledge } from '../../agent-memory/agent-memory-runtime'
import type { AgentMemoryScope } from '../../agent-memory/agent-memory-scopes'
import { trackerAdapter } from '../trackers/tracker-service'

/** Tasks go to the project's Local tracker: its source id is the repo id. */
export const CALL_TASK_TRACKER = 'local'

export function repoOf(repos: readonly Repo[], owner: string | null): Repo | null {
  return owner ? (repos.find((repo) => repo.id === owner) ?? null) : null
}

export function knowledgeScopeOf(repo: Repo): AgentMemoryScope {
  return projectScope(agentMemoryRoot(), repo)
}

export async function openTasksOf(
  repo: Repo,
  listRepos: () => Repo[]
): Promise<{ key: string; title: string }[]> {
  try {
    const adapter = await trackerAdapter(CALL_TASK_TRACKER, listRepos)
    const page = await adapter.search({
      sourceId: repo.id,
      categories: ['todo', 'doing'],
      limit: 300
    })
    return page.tasks.map((task) => ({ key: task.key, title: task.title }))
  } catch {
    // No Local tasks for this project yet: the model simply gets no list.
    return []
  }
}

export async function currentDecisionsOf(repo: Repo): Promise<string[]> {
  try {
    const files = await agentMemoryProjectKnowledge().list(knowledgeScopeOf(repo))
    return files
      .filter((file) => file.kind === 'decision' && file.current)
      .map((file) => file.title)
  } catch {
    return []
  }
}
