import { afterEach, describe, expect, it } from 'vitest'
import { botMemoryChange } from '../../shared/bot-memory-lines'
import {
  agentMemoryTurnNotice,
  forgetAgentMemoryGiven,
  heardOwnAgentMemoryChange,
  rememberAgentMemoryGiven
} from './agent-memory-turn-notice'

const shown = (lines: string[]) => [
  { scope: 'you', label: 'You', path: '/m/you/MEMORY.md', lines, omitted: 0 }
]
const rule = '- 2026-12-13 Rule: answer in simple English · from: Codex Chat "a"'
const redis = '- 2026-12-13 Decided: drop Redis · from: Gemini Chat "b"'
const pnpm = '- 2026-12-13 Prefers: pnpm · from: Claude Chat "c"'

afterEach(forgetAgentMemoryGiven)

describe('agent memory turn notice', () => {
  it('tells a chat only what changed since it last heard, once', () => {
    rememberAgentMemoryGiven('chat-1', shown([rule]))
    expect(agentMemoryTurnNotice('chat-1', shown([rule]))).toBeNull()

    const plan = agentMemoryTurnNotice('chat-1', shown([redis]))
    expect(plan?.text).toContain('Added: 2026-12-13 Decided: drop Redis')
    expect(plan?.text).toContain('Removed: 2026-12-13 Rule: answer in simple English')
    // Not taken yet: the next turn still carries it.
    expect(agentMemoryTurnNotice('chat-1', shown([redis]))).not.toBeNull()
    plan?.given({ instructionsRecorded: false })
    expect(agentMemoryTurnNotice('chat-1', shown([redis]))).toBeNull()
  })

  it("does not repeat a chat's own save, and skips chats never given the memory", () => {
    rememberAgentMemoryGiven('chat-1', shown([rule]))
    heardOwnAgentMemoryChange('chat-1', 'you', botMemoryChange(rule, `${pnpm}\n${rule}`))
    expect(agentMemoryTurnNotice('chat-1', shown([pnpm, rule]))).toBeNull()
    expect(agentMemoryTurnNotice('chat-2', shown([pnpm]))).toBeNull()
  })
})
