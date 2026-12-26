import { describe, expect, it, vi } from 'vitest'
import { normalizeAgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-config'
import type { RequestPermissionRequest } from '../../acp/generated/acp-protocol.generated'
import { acpAgentRuleResponse } from './acp-agent-rules'

vi.mock('./agent-rules-store', () => {
  const config = normalizeAgentRulesConfig({
    all: { allow: ['Bash(pnpm test:*)'], deny: ['Bash(rm:*)'] }
  })
  return { loadAgentRulesConfig: async () => config, agentRulesConfigNow: () => config }
})
vi.mock('../../bots/chats/bot-chat-status-line', () => ({ writeInChat: () => undefined }))

const ALL_OPTIONS: RequestPermissionRequest['options'] = [
  { optionId: 'always', name: 'Always allow', kind: 'allow_always' },
  { optionId: 'once', name: 'Allow', kind: 'allow_once' },
  { optionId: 'never', name: 'Never', kind: 'reject_always' },
  { optionId: 'no', name: 'Reject', kind: 'reject_once' }
]

function shell(command: string, options = ALL_OPTIONS): RequestPermissionRequest {
  return {
    sessionId: 'acp-1',
    toolCall: { toolCallId: 'c1', kind: 'execute', title: 'Shell', rawInput: { command } },
    options
  }
}

describe('ACP agent rules', () => {
  it('picks only one-time options, never one the agent would remember', async () => {
    expect(await acpAgentRuleResponse('gemini', 's', '/w', shell('pnpm test'))).toEqual({
      outcome: { outcome: 'selected', optionId: 'once' }
    })
    expect(await acpAgentRuleResponse('gemini', 's', '/w', shell('rm -f x'))).toEqual({
      outcome: { outcome: 'selected', optionId: 'no' }
    })
    expect(await acpAgentRuleResponse('gemini', 's', '/w', shell('ls'))).toBeNull()
  })

  it('a deny with no one-time refusal cancels; an allow with no one-time allow asks', async () => {
    const alwaysOnly = ALL_OPTIONS.filter((option) => option.kind.endsWith('always'))
    expect(await acpAgentRuleResponse('gemini', 's', '/w', shell('rm -f x', alwaysOnly))).toEqual({
      outcome: { outcome: 'cancelled' }
    })
    expect(
      await acpAgentRuleResponse('gemini', 's', '/w', shell('pnpm test', alwaysOnly))
    ).toBeNull()
  })
})
