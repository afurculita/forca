// Forca fork: upstream's Claude control surface plus the recap side question
// (fleet/session-recap/claude-side-question.ts). The two connection builders import
// createClaudeControlSurface from here, so upstream's control file stays as it is.
import {
  CLAUDE_DEFAULT_REQUEST_TIMEOUT_MS,
  ClaudeControlRequestError,
  createClaudeControlSurface as createUpstreamControlSurface,
  runClaudeControl,
  type ClaudeControlQuery,
  type ClaudeControlSurface as UpstreamControlSurface
} from '../claude-agent-sdk-control-requests'
import {
  forcaClaudeSideQuestion,
  type ForcaClaudeSideQuestion
} from '../../../fleet/session-recap/claude-side-question'

export type ClaudeControlSurface = UpstreamControlSurface & {
  askSideQuestion?: ForcaClaudeSideQuestion
}

const missingControl = (subtype: string): Promise<never> =>
  Promise.reject(new ClaudeControlRequestError(subtype, `this SDK exposes no ${subtype} request`))

export function createClaudeControlSurface(query: ClaudeControlQuery): ClaudeControlSurface {
  // The same timed request upstream's surface runs each control through.
  const run = <T>(
    subtype: string,
    invoke: (query: ClaudeControlQuery) => Promise<T>,
    timeoutMs: number | null = CLAUDE_DEFAULT_REQUEST_TIMEOUT_MS
  ): Promise<T> => {
    const timedQuery = timeoutMs === null ? undefined : query.withControlRequestTimeout?.(timeoutMs)
    return runClaudeControl(
      subtype,
      () => invoke(timedQuery ?? query),
      timedQuery ? null : timeoutMs
    )
  }
  return {
    ...createUpstreamControlSurface(query),
    askSideQuestion: forcaClaudeSideQuestion(run, missingControl)
  }
}
