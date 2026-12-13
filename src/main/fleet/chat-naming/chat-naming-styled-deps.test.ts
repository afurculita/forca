import { describe, expect, it, vi } from 'vitest'
import { agentSessionRecordFixture } from '../../native-chat/testing/agent-session-record-test-fixture'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { DEFAULT_CHAT_NAMING_CONFIG } from '../../../shared/fleet/chat-naming/chat-naming-style'
import { styledNamingDeps } from './chat-naming-styled-deps'

describe('styledNamingDeps', () => {
  it("gives the naming agent the chat's project style", async () => {
    const generate = vi.fn(async (_record: unknown, _text: string) => ({
      name: 'Fix the login redirect loop on the settings page'
    }))
    const deps = styledNamingDeps({ generate } as unknown as StructuredChatNamingDeps, () => ({
      ...DEFAULT_CHAT_NAMING_CONFIG,
      projects: { 'repo-1': { preset: 'short' } }
    }))
    const record = agentSessionRecordFixture({
      sessionId: 's',
      location: { workspaceId: 'repo-1::/work/repo' }
    })
    const result = await deps.generate(record, 'fix login')
    expect(generate.mock.calls[0][1]).toContain('Use 2 to 4 words')
    expect(result).toEqual({ name: 'Fix the login redirect loop on the' })
  })

  it('leaves other projects on the default style', async () => {
    const generate = vi.fn(async (_record: unknown, _text: string) => ({ name: 'Login fix' }))
    const deps = styledNamingDeps({ generate } as unknown as StructuredChatNamingDeps, () => ({
      ...DEFAULT_CHAT_NAMING_CONFIG,
      projects: { 'repo-1': { preset: 'short' } }
    }))
    const record = agentSessionRecordFixture({
      sessionId: 's',
      location: { workspaceId: 'repo-2::/work/other' }
    })
    await deps.generate(record, 'fix login')
    expect(generate.mock.calls[0][1]).toBe('fix login')
  })
})
