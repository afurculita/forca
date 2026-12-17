import type { CiRunFacts } from '../../../shared/fleet/link-routing'
import { ghExecFileAsync } from '../../git/command-runner/hosted-cli/gh-exec-file'

/**
 * Forca fork (fleet/plans/link-routing.md, step 5): a GitHub Actions run's branch, pull requests
 * and result, so a run link can land in the workspace of its branch and offer "Fix the failing
 * check" only when it failed. Uses the signed-in `gh`.
 */

// A run whose conclusion is one of these failed, for the button.
const FAILED = new Set(['failure', 'timed_out', 'startup_failure', 'cancelled', 'action_required'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** `gh api repos/<o>/<r>/actions/runs/<id>` output → what routing needs. */
export function ciRunFrom(parsed: unknown): CiRunFacts | null {
  if (!isRecord(parsed)) {
    return null
  }
  const branch = typeof parsed.head_branch === 'string' ? parsed.head_branch : null
  const conclusion = typeof parsed.conclusion === 'string' ? parsed.conclusion : null
  const prs = Array.isArray(parsed.pull_requests) ? parsed.pull_requests : []
  const prNumbers = prs
    .map((pr) => (isRecord(pr) && typeof pr.number === 'number' ? pr.number : null))
    .filter((number): number is number => number !== null)
  return {
    branch,
    prNumbers,
    failed: conclusion === null ? null : FAILED.has(conclusion)
  }
}

export async function readCiRun(
  host: string,
  ownerRepo: string,
  runId: string
): Promise<CiRunFacts | null> {
  // E2E tests set FORCA_CI_RUN to the run's JSON instead of asking GitHub.
  const fake = process.env.FORCA_CI_RUN
  if (fake) {
    try {
      return ciRunFrom(JSON.parse(fake))
    } catch {
      return null
    }
  }
  if (
    !/^[a-z0-9.-]+$/i.test(host) ||
    !/^[\w.-]+\/[\w.-]+$/.test(ownerRepo) ||
    !/^\d+$/.test(runId)
  ) {
    return null
  }
  try {
    const { stdout } = await ghExecFileAsync(['api', `repos/${ownerRepo}/actions/runs/${runId}`], {
      host
    })
    return ciRunFrom(JSON.parse(stdout))
  } catch {
    // Not signed in to gh, no access, or offline: the link still lands by its repo.
    return null
  }
}
