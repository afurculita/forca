// Forca fork: the first message of the GitHub tab's Fix chat for a failed Actions run
// (fleet/plans/github-sidebar.md).
import type { GitHubRunFailureContext } from '../../../../shared/fleet/github-repo/github-repo-types'

export function runFixPrompt(slug: string, context: GitHubRunFailureContext): string {
  const { run, failedJobs } = context
  const where = run.branch ? ` on branch \`${run.branch}\`` : ''
  const lines = [
    `The GitHub Actions run "${run.workflow}" failed${where} in ${slug} (${run.title}).`,
    `Run: ${run.url}`,
    '',
    'Find out why and fix it. Use `gh run view` for more detail if the log below is not enough.'
  ]
  if (failedJobs.length === 0) {
    lines.push('', 'GitHub listed no failed jobs; read the run page for what went wrong.')
  }
  for (const job of failedJobs) {
    lines.push(
      '',
      `Failed job "${job.name}" (${job.url}). The end of its log:`,
      '```',
      job.logTail?.trim() || '(the log could not be read)',
      '```'
    )
  }
  return lines.join('\n')
}
