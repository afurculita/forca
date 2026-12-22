// Forca fork: what the right-sidebar GitHub tab shows for a repo (fleet/plans/github-sidebar.md).

/** `noRepo`: the workspace has no GitHub remote, so the tab hides. */
export type GitHubRepoFailure = { ok: false; error: string; noAccess?: boolean; noRepo?: boolean }
export type GitHubRepoResult<T> = ({ ok: true } & T) | GitHubRepoFailure

export type GitHubRunState = 'running' | 'queued' | 'success' | 'failure' | 'cancelled' | 'other'

export type GitHubRepoRun = {
  id: number
  workflow: string
  title: string
  branch: string | null
  event: string
  actor: string | null
  state: GitHubRunState
  /** Raw GitHub conclusion, e.g. 'timed_out', for wording. */
  conclusion: string | null
  attempt: number
  startedAt: string | null
  updatedAt: string
  url: string
}

export type GitHubRepoRunStatus = {
  /** `owner/name` and its web address, for the panel head. */
  slug: string
  url: string
  defaultBranch: string
  running: number
  /** The newest finished run on the default branch; drives the icon's red dot. */
  defaultBranchState: GitHubRunState | null
}

export type GitHubRepoBranch = {
  name: string
  ahead: number | null
  behind: number | null
  committedAt: string | null
  pullRequest: number | null
}

export type GitHubRepoRelease = {
  name: string
  tag: string
  draft: boolean
  prerelease: boolean
  publishedAt: string | null
  url: string
}

export type GitHubRepoDeployment = {
  environment: string
  state: string
  createdAt: string
  commit: string | null
  url: string | null
}

export type GitHubAlertCounts = {
  critical: number
  high: number
  medium: number
  low: number
}

export type GitHubRepoAlerts = {
  dependabot: GitHubAlertCounts | 'noAccess'
  codeScanning: GitHubAlertCounts | 'noAccess'
}

export type GitHubRunFailedJob = { id: number; name: string; url: string; logTail: string | null }

export type GitHubRunFailureContext = {
  run: GitHubRepoRun
  failedJobs: GitHubRunFailedJob[]
}

export type GitHubRepoSection = 'runs' | 'branches' | 'releases' | 'deployments' | 'alerts'

export type GitHubRepoSectionData =
  | { section: 'runs'; runs: GitHubRepoRun[] }
  | { section: 'branches'; branches: GitHubRepoBranch[] }
  | { section: 'releases'; releases: GitHubRepoRelease[] }
  | { section: 'deployments'; deployments: GitHubRepoDeployment[] }
  | { section: 'alerts'; alerts: GitHubRepoAlerts }
