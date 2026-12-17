import type { FleetBuildStatus } from './build-status'
import type { FleetConsoleError, FleetFailedRequest } from './page-errors'

// Forca fork (LOCAL-268): after an agent's turn that changed files, Forca reloads the workspace's
// local page, checks it for errors and shows a before/after view in the agent's chat.

export const FLEET_PAGE_CHECK_CHANNELS = {
  shot: 'fleet:pageCheck:shot',
  check: 'fleet:pageCheck:check',
  fingerprint: 'fleet:pageCheck:fingerprint'
} as const

/** A screenshot saved to a file, with a small JPEG of it to show in the chat. */
export type FleetPageShot = {
  path: string
  /** A `data:` URL; null when the picture could not be made smaller. */
  thumbnail: string | null
}

/** The page after Forca reloaded it and waited for it to settle. */
export type FleetPageCheckResult = {
  url: string
  title: string
  consoleErrors: FleetConsoleError[]
  failedRequests: FleetFailedRequest[]
  /** What the dev server's live-reload socket says about the build; null when unknown. */
  build: FleetBuildStatus | null
  /** The page as it looks after the reload; null when it could not be taken. */
  after: FleetPageShot | null
}

export type FleetPageCheckApi = {
  /** Saves a screenshot of the page as it looks now; `label` names the file (`before`, `after`). */
  shot: (browserPageId: string, label: string) => Promise<FleetPageShot | null>
  /** Reloads the page, waits for it to settle and reports what went wrong; null when it is gone. */
  check: (browserPageId: string) => Promise<FleetPageCheckResult | null>
  /**
   * A short text that changes whenever a file in the worktree changes (git's list of changed
   * files and their modified times); null when it cannot be read.
   */
  fingerprint: (worktreePath: string) => Promise<string | null>
}

/** The paths in `git status --porcelain=v1 -z` output. A rename's old path is skipped. */
export function porcelainPaths(output: string): string[] {
  const tokens = output.split('\0')
  const paths: string[] = []
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] ?? ''
    if (token.length < 4 || token[2] !== ' ') {
      continue
    }
    paths.push(token.slice(3))
    if (token[0] === 'R' || token[0] === 'C') {
      index += 1
    }
  }
  return paths
}
