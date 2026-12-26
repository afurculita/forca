import { describe, expect, it, vi } from 'vitest'
import { normalizeAgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-config'
import { CLAUDE_PERMISSION_REQUEST_DECISION } from '../../agent-hooks/server/claude/claude-permission-hook-hold'
import {
  AGENT_TOOL_DECISION_HEADER,
  CLAUDE_PRE_TOOL_USE_DECISION
} from '../../agent-hooks/tool-events/agent-tool-plugin-hooks'
import { terminalClaudeAgentRuleReply } from './terminal-claude-agent-rules'

vi.mock('./agent-rules-store', () => {
  const config = normalizeAgentRulesConfig({
    all: { allow: ['Bash(pnpm test:*)'], deny: ['Bash(rm -rf:*)'] }
  })
  return { loadAgentRulesConfig: async () => config, agentRulesConfigNow: () => config }
})

async function post(event: 'PreToolUse' | 'PermissionRequest', command: string) {
  const body = {
    paneKey: 'p',
    payload: JSON.stringify({
      hook_event_name: event,
      tool_name: 'Bash',
      tool_input: { command },
      cwd: '/work/app'
    })
  }
  const decision =
    event === 'PreToolUse' ? CLAUDE_PRE_TOOL_USE_DECISION : CLAUDE_PERMISSION_REQUEST_DECISION
  return await terminalClaudeAgentRuleReply('claude', body, {
    [AGENT_TOOL_DECISION_HEADER]: decision
  })
}

// The hook script prints Orca's reply only when it has these shapes (claude-hook-decision-script.ts).
const PRE_TOOL_USE_SHAPE = /^\{"hookSpecificOutput":\{"hookEventName":"PreToolUse".*\}\}$/
const PERMISSION_SHAPE =
  /^\{"hookSpecificOutput":\{"hookEventName":"PermissionRequest","decision":\{"behavior":".*\}\}\}$/

describe('terminal Claude Code agent rules', () => {
  it('PreToolUse denies a blocked call in the shape the hook script prints, and never allows', async () => {
    const denied = await post('PreToolUse', 'rm -rf build')
    expect(denied).toMatch(PRE_TOOL_USE_SHAPE)
    expect(JSON.parse(denied ?? '{}').hookSpecificOutput.permissionDecision).toBe('deny')
    expect(await post('PreToolUse', 'pnpm test')).toBeNull()
  })

  it('PermissionRequest allows an allowed call, for this one request only', async () => {
    const allowed = await post('PermissionRequest', 'pnpm test')
    expect(allowed).toMatch(PERMISSION_SHAPE)
    expect(JSON.parse(allowed ?? '{}').hookSpecificOutput.decision).toEqual({ behavior: 'allow' })
    expect(await post('PermissionRequest', 'ls')).toBeNull()
  })

  it('answers only Claude posts that wait for an answer', async () => {
    const body = {
      payload: {
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'rm -rf x' }
      }
    }
    expect(await terminalClaudeAgentRuleReply('claude', body, {})).toBeNull()
    expect(
      await terminalClaudeAgentRuleReply('codex', body, {
        [AGENT_TOOL_DECISION_HEADER]: CLAUDE_PRE_TOOL_USE_DECISION
      })
    ).toBeNull()
  })
})
