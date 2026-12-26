// Forca fork: holds a paused Claude chat's next tool call, subagents' included, in the rules hook.
import type { HookJSONOutput } from '@anthropic-ai/claude-agent-sdk'
import { waitWhileSessionHeld } from './session-pause'

/** A hook that times out lets the tool run, so the matcher waits a full day. */
export const CLAUDE_PAUSE_HOOK_TIMEOUT_S = 24 * 60 * 60

/** Null to go on; a deny when the chat stopped while the call was held. */
export async function claudePauseGate(
  sessionId: string,
  signal: AbortSignal
): Promise<HookJSONOutput | null> {
  if ((await waitWhileSessionHeld(sessionId, signal)) !== 'closed') {
    return null
  }
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'The chat was stopped while it was paused.'
    }
  }
}
