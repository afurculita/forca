// Forca fork: the reads and acts behind the `fleetGitHub.*` methods (fleet/plans/github-sidebar.md).
import type {
  GitHubRepoAlerts,
  GitHubRepoBranch,
  GitHubRepoDeployment,
  GitHubRepoRelease,
  GitHubRepoResult,
  GitHubRepoRun,
  GitHubRepoRunStatus,
  GitHubRepoSection,
  GitHubRunFailureContext
} from '../../../shared/fleet/github-repo/github-repo-types'
import { withRepoGh, type FleetGitHubTarget } from './github-repo-gh'
import { listRepoRuns, readRunStatus } from './github-repo-runs'
import { readAlerts, readBranches, readDeployments, readReleases } from './github-repo-sections'
import { cancelRun, readRunFailureContext, rerunRun } from './github-repo-run-actions'

export type { FleetGitHubTarget }

export type GitHubRepoSectionData =
  | { section: 'runs'; runs: GitHubRepoRun[] }
  | { section: 'branches'; branches: GitHubRepoBranch[] }
  | { section: 'releases'; releases: GitHubRepoRelease[] }
  | { section: 'deployments'; deployments: GitHubRepoDeployment[] }
  | { section: 'alerts'; alerts: GitHubRepoAlerts }

export function getRunStatus(
  target: FleetGitHubTarget
): Promise<GitHubRepoResult<{ status: GitHubRepoRunStatus }>> {
  return withRepoGh(target, async (gh) => ({ ok: true, status: (await readRunStatus(gh)).status }))
}

export function getRepoSection(
  target: FleetGitHubTarget,
  section: GitHubRepoSection
): Promise<GitHubRepoResult<{ data: GitHubRepoSectionData }>> {
  return withRepoGh<{ data: GitHubRepoSectionData }>(target, async (gh) => {
    switch (section) {
      case 'runs':
        return { ok: true, data: { section, runs: await listRepoRuns(gh) } }
      case 'branches':
        return { ok: true, data: { section, branches: await readBranches(gh) } }
      case 'releases':
        return { ok: true, data: { section, releases: await readReleases(gh) } }
      case 'deployments':
        return { ok: true, data: { section, deployments: await readDeployments(gh) } }
      case 'alerts':
        return { ok: true, data: { section, alerts: await readAlerts(gh) } }
    }
  })
}

export function cancelRepoRun(
  target: FleetGitHubTarget,
  runId: number
): Promise<GitHubRepoResult<object>> {
  return withRepoGh(target, async (gh) => {
    await cancelRun(gh, runId)
    return { ok: true }
  })
}

export function rerunRepoRun(
  target: FleetGitHubTarget,
  runId: number,
  failedOnly: boolean
): Promise<GitHubRepoResult<object>> {
  return withRepoGh(target, async (gh) => {
    await rerunRun(gh, runId, failedOnly)
    return { ok: true }
  })
}

export function getRunFailureContext(
  target: FleetGitHubTarget,
  runId: number
): Promise<GitHubRepoResult<{ context: GitHubRunFailureContext }>> {
  return withRepoGh(target, async (gh) => {
    const context = await readRunFailureContext(gh, runId)
    return context ? { ok: true, context } : { ok: false, error: 'Run not found.' }
  })
}
