import type { FleetConsoleError, FleetFailedRequest } from './page-errors'
import { explainRequestErrors, requestErrorEnglish } from './request-errors'

// Forca fork (LOCAL-265): the message "Fix with agent" sends to the room's agent about a local
// page with errors: where it is, what it logged, what failed, a screenshot and the server's output.

export type FixWithAgentInput = {
  /** The browser page id the `orca` CLI takes as `--page`. */
  pageId: string
  url: string
  title: string
  consoleErrors: readonly FleetConsoleError[]
  failedRequests: readonly FleetFailedRequest[]
  screenshotPath: string | null
  /** The server's terminal: what runs there (`vite on port 5173`) and its last lines. */
  server: { label: string; lines: readonly string[] } | null
  /** The dev server's build error from its live-reload socket (LOCAL-263). */
  buildError?: string | null
}

const MAX_ERROR_CHARS = 600
const MAX_SERVER_LINES = 40
const MAX_SERVER_LINE_CHARS = 300

function cut(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

/** `14:03:09`, in this Mac's time zone. */
export function clockTime(at: number): string {
  const date = new Date(at)
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

/** One line per error; the same error logged again right after is folded into `(×n)`. */
export function consoleErrorLines(errors: readonly FleetConsoleError[]): string[] {
  const groups: { at: number; text: string; times: number }[] = []
  for (const error of errors) {
    const where = error.source
      ? ` (at ${error.source}${error.line > 0 ? `:${error.line}` : ''})`
      : ''
    const text = `${cut(error.text.trim(), MAX_ERROR_CHARS)}${where}`
    const last = groups.at(-1)
    if (last?.text === text) {
      last.times += 1
    } else {
      groups.push({ at: error.at, text, times: 1 })
    }
  }
  return groups.map(
    (group) =>
      `[${clockTime(group.at)}] ${group.text}${group.times > 1 ? ` (×${group.times})` : ''}`
  )
}

function failedRequestLine(request: FleetFailedRequest): string {
  const status = request.status === null ? 'network error' : String(request.status)
  return `[${clockTime(request.at)}] ${status} ${request.url}`
}

function block(heading: string, lines: readonly string[]): string[] {
  return ['', heading, '<<<', ...lines, '>>>']
}

export function fixWithAgentPrompt(input: FixWithAgentInput): string {
  const page = input.title.trim() ? `${input.title.trim()} (${input.url})` : input.url
  const parts = [
    'The local page I am working on shows errors. Find the cause in the code and fix it.',
    '',
    `Page: ${page}`
  ]
  if (input.screenshotPath) {
    parts.push(`A screenshot of the page as I see it now: ${input.screenshotPath}`)
  }
  if (input.buildError) {
    parts.push(...block("The dev server's build failed:", input.buildError.split('\n')))
  }
  if (input.consoleErrors.length > 0) {
    parts.push(
      ...block(
        'Console errors since the page loaded, oldest first:',
        consoleErrorLines(input.consoleErrors)
      )
    )
  }
  const notes = explainRequestErrors(input.consoleErrors).map(requestErrorEnglish)
  if (notes.length > 0) {
    parts.push(
      '',
      'What the blocked requests above usually mean:',
      ...notes.map((note) => `- ${note.problem} Likely fix: ${note.fix}`)
    )
  }
  if (input.failedRequests.length > 0) {
    parts.push(
      ...block('Failed requests, oldest first:', input.failedRequests.map(failedRequestLine))
    )
  }
  if (input.server) {
    const lines = input.server.lines
      .slice(-MAX_SERVER_LINES)
      .map((line) => cut(line, MAX_SERVER_LINE_CHARS))
    parts.push(
      ...block(
        `The last lines of the server's terminal (${input.server.label}):`,
        lines.length > 0 ? lines : ['(empty)']
      )
    )
  }
  parts.push(
    '',
    `Read and drive the page with the orca CLI and \`--page ${input.pageId}\` (\`orca snapshot\`, \`orca eval\`, \`orca reload\`).`,
    'When the fix is in, reload the page and check that the errors are gone.',
    'Then tell me in a few short plain sentences what was wrong and what you changed.'
  )
  return parts.join('\n')
}
