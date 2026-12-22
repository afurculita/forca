// Forca fork: a repo's Actions runs and the run status behind the GitHub tab's dot
// (fleet/plans/github-sidebar.md).
import type {
  GitHubRepoRun,
  GitHubRepoRunStatus,
  GitHubRunState
} from '../../../shared/fleet/github-repo/github-repo-types'
import { asArray, asRecord, num, str, type RepoGh } from './github-repo-gh'

const RUN_PAGE = 30
const DEFAULT_BRANCH_TTL_MS = 60 * 60 * 1000
const defaultBranches = new Map<string, { name: string; at: number }>()

export function runState(status: unknown, conclusion: unknown): GitHubRunState {
  if (status === 'in_progress') {
    return 'running'
  }
  if (status !== 'completed') {
    return 'queued'
  }
  if (conclusion === 'success') {
    return 'success'
  }
  if (conclusion === 'failure' || conclusion === 'timed_out' || conclusion === 'startup_failure') {
    return 'failure'
  }
  return conclusion === 'cancelled' ? 'cancelled' : 'other'
}

export function mapRun(value: unknown): GitHubRepoRun | null {
  const run = asRecord(value)
  const id = num(run.id)
  const url = str(run.html_url)
  if (id === null || !url) {
    return null
  }
  return {
    id,
    workflow: str(run.name) ?? 'Workflow',
    title: str(run.display_title) ?? '',
    branch: str(run.head_branch),
    event: str(run.event) ?? '',
    actor: str(asRecord(run.triggering_actor).login) ?? str(asRecord(run.actor).login),
    state: runState(run.status, run.conclusion),
    conclusion: str(run.conclusion),
    attempt: num(run.run_attempt) ?? 1,
    startedAt: str(run.run_started_at),
    updatedAt: str(run.updated_at) ?? '',
    url
  }
}

export async function listRepoRuns(gh: RepoGh): Promise<GitHubRepoRun[]> {
  const page = await gh.getJson(
    `${gh.repoPath}/actions/runs?per_page=${RUN_PAGE}&exclude_pull_requests=true`
  )
  return asArray(asRecord(page).workflow_runs)
    .map(mapRun)
    .filter((run): run is GitHubRepoRun => run !== null)
}

export async function defaultBranchOf(gh: RepoGh): Promise<string> {
  const key = `${gh.ownerRepo.host ?? ''}/${gh.repoPath}`
  const cached = defaultBranches.get(key)
  if (cached && Date.now() - cached.at < DEFAULT_BRANCH_TTL_MS) {
    return cached.name
  }
  const name = str(asRecord(await gh.getJson(gh.repoPath)).default_branch) ?? 'main'
  defaultBranches.set(key, { name, at: Date.now() })
  return name
}

const isActive = (state: GitHubRunState): boolean => state === 'running' || state === 'queued'

/** Red when any workflow's newest finished run on the default branch failed. */
export function defaultBranchState(
  runs: readonly GitHubRepoRun[],
  defaultBranch: string
): GitHubRunState | null {
  const seen = new Set<string>()
  let state: GitHubRunState | null = null
  for (const run of runs) {
    if (run.branch !== defaultBranch || isActive(run.state) || seen.has(run.workflow)) {
      continue
    }
    seen.add(run.workflow)
    if (run.state === 'failure') {
      return 'failure'
    }
    state ??= run.state
  }
  return state
}

export async function readRunStatus(
  gh: RepoGh
): Promise<{ status: GitHubRepoRunStatus; runs: GitHubRepoRun[] }> {
  const [defaultBranch, runs] = await Promise.all([defaultBranchOf(gh), listRepoRuns(gh)])
  return {
    runs,
    status: {
      slug: `${gh.ownerRepo.owner}/${gh.ownerRepo.repo}`,
      url: `https://${gh.ownerRepo.host ?? 'github.com'}/${gh.ownerRepo.owner}/${gh.ownerRepo.repo}`,
      defaultBranch,
      running: runs.filter((run) => isActive(run.state)).length,
      defaultBranchState: defaultBranchState(runs, defaultBranch)
    }
  }
}
