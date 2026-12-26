import type { HookCallback, HookInput } from '@anthropic-ai/claude-agent-sdk'
import { describe, expect, it, vi } from 'vitest'
import { normalizeAgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-config'
import { withClaudeAgentRules, withClaudeAgentRulesHook } from './claude-agent-rules'

vi.mock('./agent-rules-store', () => {
  const config = normalizeAgentRulesConfig({
    all: { allow: ['Bash(pnpm test:*)'], ask: ['Bash(git push:*)'], deny: ['Bash(rm -rf:*)'] }
  })
  return { loadAgentRulesConfig: async () => config, agentRulesConfigNow: () => config }
})
vi.mock('../../bots/chats/bot-chat-status-line', () => ({ writeInChat: () => undefined }))

const signal = new AbortController().signal

function preToolUse(command: string): HookInput {
  return {
    hook_event_name: 'PreToolUse',
    session_id: 'claude-session',
    transcript_path: '/tmp/t.jsonl',
    cwd: '/work/app',
    permission_mode: 'bypassPermissions',
    tool_name: 'Bash',
    tool_input: { command },
    tool_use_id: 'toolu_1'
  }
}

describe('Claude agent rules', () => {
  it('adds the rules hook after the launch own hooks, so their ids stay put', () => {
    const own: HookCallback = async () => ({})
    const { hooks } = withClaudeAgentRulesHook({ PreToolUse: [{ hooks: [own] }] }, 's1', '/work')
    expect(hooks.PreToolUse?.[0]?.hooks[0]).toBe(own)
    expect(hooks.PreToolUse).toHaveLength(2)
  })

  it('the hook denies a blocked command in Full access, and never allows', async () => {
    const { hooks } = withClaudeAgentRulesHook(undefined, 's1', '/work/app')
    const hook = hooks.PreToolUse?.[0]?.hooks[0]
    const denied = await hook?.(preToolUse('pnpm test && rm -rf /'), 'toolu_1', { signal })
    expect(denied).toMatchObject({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny' }
    })
    expect(JSON.stringify(denied)).toContain('Bash(rm -rf:*)')
    // An allowed command is left to Claude's own permission check.
    expect(await hook?.(preToolUse('pnpm test'), 'toolu_1', { signal })).toEqual({})
  })

  it('canUseTool takes an allow rule, and shows the card for ask or no rule', async () => {
    withClaudeAgentRulesHook(undefined, 's2', '/work/app')
    const card = { behavior: 'deny' as const, message: 'card' }
    const ask = async () => card
    const gate = (command: string) => withClaudeAgentRules('s2', 'Bash', { command }, {}, ask)
    expect(await gate('pnpm test')).toEqual({
      behavior: 'allow',
      updatedInput: { command: 'pnpm test' }
    })
    expect(await gate('git push')).toBe(card)
    expect(await gate('ls')).toBe(card)
  })
})
