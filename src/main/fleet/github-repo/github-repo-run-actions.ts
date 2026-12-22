// Forca fork: Cancel, Rerun and the Fix chat's failure details for a run in the GitHub tab
// (fleet/plans/github-sidebar.md).
import type {
  GitHubRunFailedJob,
  GitHubRunFailureContext
} from '../../../shared/fleet/github-repo/github-repo-types'
import { PR_CHECK_LOG_MAX_BUFFER } from '../../github/client/check/check-job-log-download'
import { asArray, asRecord, num, str, type RepoGh } from './github-repo-gh'
import { mapRun } from './github-repo-runs'

const FAILED_JOB_LIMIT = 5
const LOG_TAIL_LINES = 80
const FAILED = new Set(['failure', 'timed_out', 'startup_failure'])

export async function cancelRun(gh: RepoGh, runId: number): Promise<void> {
  await gh.post(`${gh.repoPath}/actions/runs/${runId}/cancel`)
}

export async function rerunRun(gh: RepoGh, runId: number, failedOnly: boolean): Promise<void> {
  await gh.post(
    `${gh.repoPath}/actions/runs/${runId}/${failedOnly ? 'rerun-failed-jobs' : 'rerun'}`
  )
}

// Why: Actions logs prefix each line with an ISO timestamp and carry ANSI colors.
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z ?/
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g

export function logTail(log: string, lines = LOG_TAIL_LINES): string {
  const clean = log
    .replace(ANSI, '')
    .split(/\r?\n/)
    .map((line) => line.replace(TIMESTAMP, ''))
  while (clean.length > 0 && !clean.at(-1)?.trim()) {
    clean.pop()
  }
  return clean.slice(-lines).join('\n')
}

async function readJobLogTail(gh: RepoGh, jobId: number): Promise<string | null> {
  try {
    return logTail(
      await gh.getText(`${gh.repoPath}/actions/jobs/${jobId}/logs`, PR_CHECK_LOG_MAX_BUFFER)
    )
  } catch {
    // Why: logs of a job still running, or expired, are not there; the chat still gets names.
    return null
  }
}

export async function readRunFailureContext(
  gh: RepoGh,
  runId: number,
  withLogs = true
): Promise<GitHubRunFailureContext | null> {
  const [runValue, jobsValue] = await Promise.all([
    gh.getJson(`${gh.repoPath}/actions/runs/${runId}`),
    gh.getJson(`${gh.repoPath}/actions/runs/${runId}/jobs?filter=latest&per_page=100`)
  ])
  const run = mapRun(runValue)
  if (!run) {
    return null
  }
  const failed = asArray(asRecord(jobsValue).jobs)
    .map(asRecord)
    .filter((job) => FAILED.has(str(job.conclusion) ?? ''))
    .slice(0, FAILED_JOB_LIMIT)
  const failedJobs: GitHubRunFailedJob[] = []
  for (const job of failed) {
    const id = num(job.id)
    if (id === null) {
      continue
    }
    failedJobs.push({
      id,
      name: str(job.name) ?? `Job ${id}`,
      url: str(job.html_url) ?? run.url,
      logTail: withLogs ? await readJobLogTail(gh, id) : null
    })
  }
  return { run, failedJobs }
}
