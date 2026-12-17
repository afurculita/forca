import { consoleErrorLines, clockTime } from './fix-with-agent-prompt'
import type { FleetPageCheckResult, FleetPageShot } from './page-check'

// Forca fork (LOCAL-268): the note about the page check that the person can send to the agent.

export type PageCheckProblems = { console: number; requests: number; buildFailed: boolean }

export function pageCheckProblems(result: FleetPageCheckResult): PageCheckProblems {
  return {
    console: result.consoleErrors.length,
    requests: result.failedRequests.length,
    buildFailed: result.build?.state === 'error'
  }
}

export function hasPageCheckProblems(problems: PageCheckProblems): boolean {
  return problems.console > 0 || problems.requests > 0 || problems.buildFailed
}

function block(heading: string, lines: readonly string[]): string[] {
  return ['', heading, '<<<', ...lines, '>>>']
}

export function pageCheckPrompt(input: {
  /** The browser page id the `orca` CLI takes as `--page`. */
  pageId: string
  result: FleetPageCheckResult
  before: FleetPageShot | null
}): string {
  const { result } = input
  const problems = pageCheckProblems(result)
  const page = result.title.trim() ? `${result.title.trim()} (${result.url})` : result.url
  const parts = [
    hasPageCheckProblems(problems)
      ? 'After your last turn I reloaded the local page and it shows problems. Find the cause and fix it.'
      : 'After your last turn I reloaded the local page. It loaded without errors. Check that it looks right.',
    '',
    `Page: ${page}`
  ]
  if (input.before) {
    parts.push(`Screenshot before your turn: ${input.before.path}`)
  }
  if (result.after) {
    parts.push(`Screenshot after the reload: ${result.after.path}`)
  }
  if (problems.buildFailed) {
    const error = result.build?.error?.trim()
    parts.push(
      ...block("The dev server's build failed:", error ? error.split('\n') : ['(no message)'])
    )
  }
  if (result.consoleErrors.length > 0) {
    parts.push(
      ...block(
        'Console errors after the reload, oldest first:',
        consoleErrorLines(result.consoleErrors)
      )
    )
  }
  if (result.failedRequests.length > 0) {
    parts.push(
      ...block(
        'Failed requests after the reload, oldest first:',
        result.failedRequests.map(
          (request) =>
            `[${clockTime(request.at)}] ${request.status === null ? 'network error' : request.status} ${request.url}`
        )
      )
    )
  }
  parts.push(
    '',
    `Read and drive the page with the orca CLI and \`--page ${input.pageId}\` (\`orca snapshot\`, \`orca eval\`, \`orca reload\`).`,
    'Tell me in a few short plain sentences what you found.'
  )
  return parts.join('\n')
}
