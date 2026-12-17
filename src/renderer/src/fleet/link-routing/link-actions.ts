/**
 * Forca fork (fleet/plans/link-routing.md, step 5, "the link becomes an action"): which links ask
 * for an agent. A review comment on a pull request, a CI run, and an error from an error tracker.
 * Pure, so it is easy to test; `land-link.ts` puts the matching button on the landing chip.
 */

export type LinkAction =
  /** A review comment on a GitHub pull request or a GitLab merge request. */
  | { kind: 'review-comment'; number: number }
  /** A GitHub Actions run or job, a pull request's Checks tab, or a GitLab pipeline or job. */
  | { kind: 'ci-run'; runId: string | null; number: number | null }
  /** An error in Sentry, Bugsnag, Rollbar, Honeybadger or Datadog. */
  | { kind: 'error'; service: string }

function parse(href: string): URL | null {
  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

function positive(value: string | undefined): number | null {
  return value && /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null
}

// GitHub: #discussion_r123 (a review thread), #pullrequestreview-123 (a review),
// #r123 (Files tab), #issuecomment-123 (a comment on the pull request). GitLab: #note_123.
const COMMENT_HASH = /^#(?:discussion_r\d+|pullrequestreview-\d+|r\d+|issuecomment-\d+|note_\d+)$/

/** What the part of a forge path after `owner/repo` (GitLab: after `/-/`) asks for. */
export function forgeAction(rest: readonly string[], hash: string): LinkAction | null {
  const [head, second, third] = rest
  const number = positive(second)
  if (number !== null && (head === 'pull' || head === 'merge_requests')) {
    if (third === 'checks' || third === 'pipelines') {
      return { kind: 'ci-run', runId: null, number }
    }
    return COMMENT_HASH.test(hash) ? { kind: 'review-comment', number } : null
  }
  // GitHub: actions/runs/<id>[/job/<id>] or runs/<id>; GitLab: pipelines/<id>, jobs/<id>.
  if (head === 'actions' && second === 'runs' && positive(third) !== null) {
    return { kind: 'ci-run', runId: third ?? null, number: null }
  }
  if ((head === 'runs' || head === 'pipelines' || head === 'jobs') && number !== null) {
    return { kind: 'ci-run', runId: second ?? null, number: null }
  }
  // A commit's Checks tab: commit/<sha>/checks[/<id>].
  if (head === 'commit' && second && third === 'checks') {
    return { kind: 'ci-run', runId: null, number: null }
  }
  return null
}

/** Error trackers, by address. */
export function errorAction(href: string): LinkAction | null {
  const url = parse(href)
  if (!url) {
    return null
  }
  const host = url.hostname.toLowerCase()
  const path = url.pathname
  if (hostIs(host, 'sentry.io') && /\/issues\/\d+/.test(path)) {
    return { kind: 'error', service: 'Sentry' }
  }
  if (host === 'app.bugsnag.com' && /\/errors\/[0-9a-f]+/i.test(path)) {
    return { kind: 'error', service: 'Bugsnag' }
  }
  if (host === 'rollbar.com' && /\/items\/\d+/.test(path)) {
    return { kind: 'error', service: 'Rollbar' }
  }
  if (host === 'app.honeybadger.io' && /\/faults\/\d+/.test(path)) {
    return { kind: 'error', service: 'Honeybadger' }
  }
  if (
    /^app\.(?:[a-z0-9]+\.)?datadoghq\.(?:com|eu)$/.test(host) &&
    path.startsWith('/error-tracking')
  ) {
    return { kind: 'error', service: 'Datadog' }
  }
  return null
}

/** What the agent is asked, in its own words. Agents read English best, so it is not translated. */
export function actionPrompt(action: LinkAction, url: string): string {
  switch (action.kind) {
    case 'review-comment':
      return [
        `A reviewer left a comment on pull request #${action.number}: ${url}`,
        'Read the comment (for example with `gh api` or `gh pr view --comments`), make the change it asks for, and tell me what you changed.'
      ].join('\n')
    case 'ci-run':
      return [
        `This CI run failed: ${url}`,
        `Find out why (for example with \`gh run view${action.runId ? ` ${action.runId}` : ''} --log-failed\`), fix the cause, and tell me what you changed.`
      ].join('\n')
    case 'error':
      return [
        `Investigate this ${action.service} error: ${url}`,
        'Find where it comes from in this code and explain the cause. Suggest a fix, but do not change code until I say so.'
      ].join('\n')
  }
}
