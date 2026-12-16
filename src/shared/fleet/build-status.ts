// Forca fork (LOCAL-263): the build light on the dev badge. A small script in a local page listens
// to the dev server's live-reload (HMR) socket and reports what it hears; main turns those reports
// into one status per page and sends it to the app windows.

export const FLEET_BUILD_STATUS_CHANNELS = {
  follow: 'fleet:buildStatus:follow',
  changed: 'fleet:buildStatus:changed'
} as const

/** The dev servers whose live-reload socket the page script can read. */
export type FleetBuildTool = 'vite' | 'webpack' | 'next'

/**
 * Vite and Next pages show who serves them in their script tags. A webpack-dev-server page does
 * not, so the badge passes this hint when the server's command names webpack.
 */
export type FleetBuildHint = 'webpack'

export type FleetBuildState = 'building' | 'ok' | 'error'

export type FleetBuildStatus = {
  tool: FleetBuildTool
  state: FleetBuildState
  /** The build error, without terminal colors; empty when the server sent none. Null unless failed. */
  error: string | null
}

export type FleetBuildStatusEvent = {
  browserPageId: string
  /** Null when nothing is known: no live-reload socket, or it closed. */
  status: FleetBuildStatus | null
}

export type FleetBuildStatusApi = {
  /** Starts listening on the page (again after each load); resolves with what is known now. */
  follow: (browserPageId: string, hint: FleetBuildHint | null) => Promise<FleetBuildStatus | null>
  onChanged: (listener: (event: FleetBuildStatusEvent) => void) => () => void
}

/** One thing the page script heard: the message's `type` (or Next's `action`) and its first error. */
export type FleetBuildReport = {
  tool: FleetBuildTool
  event: string
  error: string | null
}

/** The line the page script logs (at debug level), followed by the report as JSON. */
export const BUILD_REPORT_MARK = '[forca] build'

const TOOLS: readonly FleetBuildTool[] = ['vite', 'webpack', 'next']
const MAX_ERROR_CHARS = 1_000
/** A terminal color code: ESC, `[`, numbers, a letter. */
const TERMINAL_COLOR = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g')

function isTool(value: unknown): value is FleetBuildTool {
  return TOOLS.some((tool) => tool === value)
}

export function parseBuildReport(message: string): FleetBuildReport | null {
  if (!message.startsWith(BUILD_REPORT_MARK)) {
    return null
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(message.slice(BUILD_REPORT_MARK.length))
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null
  }
  const tool = 'tool' in parsed ? parsed.tool : null
  const event = 'event' in parsed ? parsed.event : null
  const error = 'error' in parsed ? parsed.error : null
  if (!isTool(tool) || typeof event !== 'string') {
    return null
  }
  return { tool, event, error: typeof error === 'string' ? error : null }
}

/** Terminal colors out, blank lines out, cut short. */
export function cleanBuildError(text: string): string {
  const lines = text
    .replace(TERMINAL_COLOR, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== '')
  const joined = lines.join('\n')
  return joined.length > MAX_ERROR_CHARS ? `${joined.slice(0, MAX_ERROR_CHARS)}…` : joined
}

/**
 * The line that names the problem, for the badge's tooltip: the first one, past headings like
 * `Transform failed with 1 error:`.
 */
export function firstBuildErrorLine(error: string | null): string {
  const lines = (error ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  return lines.find((line) => !line.endsWith(':')) ?? lines[0] ?? ''
}

/**
 * What a report means for the build: a state, `null` when the socket closed (nothing is known),
 * or `undefined` when the message is not about builds (Vite's ping, Next's page list, …).
 */
function stateFor(report: FleetBuildReport): FleetBuildState | null | undefined {
  if (report.event === 'closed') {
    return null
  }
  switch (report.tool) {
    case 'vite':
      // Vite builds each file when asked, so it never says "building"; an error clears on the
      // next update. `overlay` is Vite's error overlay, already on the page when the script ran.
      if (['connected', 'update', 'full-reload'].includes(report.event)) {
        return 'ok'
      }
      return ['error', 'overlay'].includes(report.event) ? 'error' : undefined
    case 'webpack':
      if (report.event === 'invalid') {
        return 'building'
      }
      if (['ok', 'still-ok', 'warnings'].includes(report.event)) {
        return 'ok'
      }
      return report.event === 'errors' ? 'error' : undefined
    case 'next':
      if (report.event === 'building') {
        return 'building'
      }
      if (report.event === 'turbopack-connected') {
        return 'ok'
      }
      if (report.event === 'built' || report.event === 'sync') {
        return report.error === null ? 'ok' : 'error'
      }
      return report.event === 'serverError' ? 'error' : undefined
  }
}

/** The page's build status after `report`; the same object back when nothing changed. */
export function nextBuildStatus(
  previous: FleetBuildStatus | null,
  report: FleetBuildReport
): FleetBuildStatus | null {
  const state = stateFor(report)
  if (state === undefined) {
    return previous
  }
  if (state === null) {
    return null
  }
  const error = state === 'error' ? cleanBuildError(report.error ?? '') : null
  if (previous?.tool === report.tool && previous.state === state && previous.error === error) {
    return previous
  }
  return { tool: report.tool, state, error }
}

/** The hint for a server the badge found: its kind label and command line. */
export function buildWatchHint(
  kind: string,
  commandLine: string | null | undefined
): FleetBuildHint | null {
  if (kind === 'webpack') {
    return 'webpack'
  }
  return /\b(?:webpack-dev-server|react-scripts|vue-cli-service|craco)\b/.test(commandLine ?? '')
    ? 'webpack'
    : null
}
