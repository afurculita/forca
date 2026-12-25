// Forca fork: the calls behind the right-sidebar GitHub tab (fleet/plans/github-sidebar.md).
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  GitHubRepoResult,
  GitHubRepoRun,
  GitHubRepoRunStatus,
  GitHubRepoSection,
  GitHubRepoSectionData,
  GitHubRunFailureContext
} from '../../../../shared/fleet/github-repo/github-repo-types'
import type {
  GitHubWorkItem,
  ListWorkItemsResult
} from '../../../../shared/github/work-items/work-item-types'

const TIMEOUT_MS = 30_000

export type GitHubSidebarRepo = { target: RuntimeClientTarget; repoId: string }

export function readRunStatus(
  repo: GitHubSidebarRepo,
  wake = false
): Promise<GitHubRepoResult<{ status: GitHubRepoRunStatus; runs: GitHubRepoRun[] }>> {
  return callRuntimeRpc<GitHubRepoResult<{ status: GitHubRepoRunStatus; runs: GitHubRepoRun[] }>>(
    repo.target,
    'fleetGitHub.runStatus',
    { repo: repo.repoId, wakeWslDistro: wake },
    { timeoutMs: TIMEOUT_MS }
  )
}

export function readSection(
  repo: GitHubSidebarRepo,
  section: GitHubRepoSection,
  wake = false
): Promise<GitHubRepoResult<{ data: GitHubRepoSectionData }>> {
  return callRuntimeRpc<GitHubRepoResult<{ data: GitHubRepoSectionData }>>(
    repo.target,
    'fleetGitHub.repoSection',
    { repo: repo.repoId, section, wakeWslDistro: wake },
    { timeoutMs: TIMEOUT_MS }
  )
}

export function cancelRun(
  repo: GitHubSidebarRepo,
  runId: number
): Promise<GitHubRepoResult<object>> {
  return callRuntimeRpc<GitHubRepoResult<object>>(
    repo.target,
    'fleetGitHub.cancelRun',
    { repo: repo.repoId, runId },
    { timeoutMs: TIMEOUT_MS }
  )
}

export function rerunRun(
  repo: GitHubSidebarRepo,
  runId: number,
  failedOnly: boolean
): Promise<GitHubRepoResult<object>> {
  return callRuntimeRpc<GitHubRepoResult<object>>(
    repo.target,
    'fleetGitHub.rerunRun',
    { repo: repo.repoId, runId, failedOnly },
    { timeoutMs: TIMEOUT_MS }
  )
}

/** The run's failed jobs; with logs, the last 80 lines of each (slower: one download per job). */
export function readFailureContext(
  repo: GitHubSidebarRepo,
  runId: number,
  withLogs: boolean
): Promise<GitHubRepoResult<{ context: GitHubRunFailureContext }>> {
  return callRuntimeRpc<GitHubRepoResult<{ context: GitHubRunFailureContext }>>(
    repo.target,
    'fleetGitHub.runFailureContext',
    { repo: repo.repoId, runId, withLogs },
    { timeoutMs: withLogs ? 90_000 : TIMEOUT_MS }
  )
}

export const PR_QUERIES = ['review-requested:@me is:pr is:open', 'is:pr is:open'] as const
export const ISSUE_QUERIES = ['assignee:@me is:issue is:open', 'is:issue is:open'] as const

/** One page of the Tasks page's own list, so rows open the same pull request page and issue dialog. */
export async function readWorkItems(
  repo: GitHubSidebarRepo,
  query: string,
  limit: number
): Promise<GitHubWorkItem[]> {
  const result = await callRuntimeRpc<ListWorkItemsResult<Omit<GitHubWorkItem, 'repoId'>>>(
    repo.target,
    'github.listWorkItems',
    { repo: repo.repoId, limit, query },
    { timeoutMs: TIMEOUT_MS }
  )
  return result.items.map((item) => ({ ...item, repoId: repo.repoId }))
}

export function readWorkItemCount(repo: GitHubSidebarRepo, query: string): Promise<number> {
  return callRuntimeRpc<number>(
    repo.target,
    'github.countWorkItems',
    { repo: repo.repoId, query },
    { timeoutMs: TIMEOUT_MS }
  )
}
