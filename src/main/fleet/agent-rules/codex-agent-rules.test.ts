import { describe, expect, it, vi } from 'vitest'
import { normalizeAgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-config'
import { codexAgentRuleReply, observeCodexAgentRuleItem } from './codex-agent-rules'

vi.mock('./agent-rules-store', () => {
  const config = normalizeAgentRulesConfig({
    all: { allow: ['Bash(pnpm test:*)', 'Edit(src/**)'], deny: ['Bash(rm -rf:*)', 'Edit(.env)'] }
  })
  return { loadAgentRulesConfig: async () => config, agentRulesConfigNow: () => config }
})
vi.mock('../../bots/chats/bot-chat-status-line', () => ({ writeInChat: () => undefined }))

const command = (text: string, extra: Record<string, unknown> = {}) => ({
  method: 'item/commandExecution/requestApproval',
  params: { threadId: 't', turnId: 'u', itemId: 'i', command: text, cwd: '/work/app', ...extra }
})

describe('Codex agent rules', () => {
  it('answers a command approval a rule decides, and leaves the rest to the person', () => {
    expect(codexAgentRuleReply(command(`/bin/zsh -lc 'pnpm test'`), 's', null)).toEqual({
      decision: 'accept'
    })
    expect(codexAgentRuleReply(command(`/bin/zsh -lc 'rm -rf build'`), 's', null)).toEqual({
      decision: 'decline'
    })
    expect(codexAgentRuleReply(command('ls'), 's', null)).toBeNull()
  })

  it('never answers a managed checkpoint, or with a decision Codex did not offer', () => {
    expect(
      codexAgentRuleReply(command('pnpm test', { kind: 'humanCommand' }), 's', null)
    ).toBeNull()
    expect(
      codexAgentRuleReply(
        command('pnpm test', { availableDecisions: ['decline', 'cancel'] }),
        's',
        null
      )
    ).toBeNull()
  })

  it('checks a file change against the files its announced item touches', () => {
    observeCodexAgentRuleItem('s', 'item/started', {
      item: {
        type: 'fileChange',
        id: 'p1',
        changes: [{ path: '/work/app/src/a.ts' }, { path: '/work/app/.env' }]
      }
    })
    observeCodexAgentRuleItem('s', 'item/started', {
      item: { type: 'fileChange', id: 'p2', changes: [{ path: '/work/app/src/a.ts' }] }
    })
    const patch = (itemId: string) =>
      codexAgentRuleReply(
        { method: 'item/fileChange/requestApproval', params: { itemId } },
        's',
        '/work/app'
      )
    expect(patch('p1')).toEqual({ decision: 'decline' })
    expect(patch('p2')).toEqual({ decision: 'accept' })
    expect(patch('unknown')).toBeNull()
  })
})
