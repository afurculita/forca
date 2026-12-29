import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import {
  buildPosixClaudeDecisionModeLines,
  buildPosixClaudeDecisionPreludeLines,
  wrapPosixClaudeDecisionPost
} from './claude-hook-decision-script'
import { getClaudeManagedHookPlan } from './claude-managed-hook-events'

const MEMORY_ANSWER =
  '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"## Shared memory"}}'

/** The decision part of the hook script, with Orca's reply faked by `$FAKE`. */
function runHook(payload: string, env: Record<string, string> = {}): string {
  const script = [
    'spool_hook_event() { :; }',
    ...buildPosixClaudeDecisionPreludeLines(),
    ...buildPosixClaudeDecisionModeLines(),
    ...wrapPosixClaudeDecisionPost(['printf "%s" \\', '  "$FAKE"'])
  ].join('\n')
  return execFileSync('/bin/sh', ['-c', script], {
    env: { PATH: process.env.PATH ?? '', payload, FAKE: MEMORY_ANSWER, ...env },
    encoding: 'utf8'
  }).trim()
}

describe.skipIf(process.platform === 'win32')('Claude hook memory answers', () => {
  it('prints the shared memory on SessionStart', () => {
    expect(runHook('{"hook_event_name":"SessionStart","session_id":"s"}')).toBe(MEMORY_ANSWER)
  })

  it('keeps `{}` for an async prompt hook and for an answer to another event', () => {
    const prompt = '{"hook_event_name":"UserPromptSubmit","session_id":"s"}'
    expect(runHook(prompt, { ORCA_HOOK_ASYNC: '1' })).toBe('{}')
    // A waiting prompt hook asked, but a SessionStart answer is not one for it.
    expect(runHook(prompt, { CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' })).toBe('{}')
    const promptAnswer = MEMORY_ANSWER.replace('SessionStart', 'UserPromptSubmit')
    // Only a terminal with shared memory on waits for the prompt answer.
    expect(runHook(prompt, { FAKE: promptAnswer })).toBe('{}')
    expect(runHook(prompt, { FAKE: promptAnswer, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' })).toBe(
      promptAnswer
    )
    expect(runHook('{"hook_event_name":"PreToolUse","tool_name":"Bash"}')).toBe('{}')
  })
})

describe('Claude prompt hook wait', () => {
  it('waits for the prompt hook only where the shared memory answers it', () => {
    expect(getClaudeManagedHookPlan('2.1.332').asyncByEvent?.UserPromptSubmit).toBe(true)
    expect(
      getClaudeManagedHookPlan('2.1.332', false, false, true).asyncByEvent?.UserPromptSubmit
    ).toBe(false)
  })
})
