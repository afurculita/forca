import { describe, expect, it } from 'vitest'
import type { SourceControlAiSettings } from '../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import { resolveSourceControlAiForOperation } from '../../../shared/source-control/ai/source-control-ai-operation-resolution'
import { keepsAutomaticGeneration } from '../../native-chat/conversation-naming/structured-chat-automatic-generation'
import { agentSessionRecordFixture } from '../../native-chat/testing/agent-session-record-test-fixture'
import { withHaikuNamingDefault } from './chat-naming-haiku-default'

const claudeChat = agentSessionRecordFixture({ sessionId: 'chat-1', provider: 'claude' })

function aiSettings(overrides: Partial<SourceControlAiSettings> = {}): SourceControlAiSettings {
  return {
    enabled: true,
    actions: { conversationName: { commandInputTemplate: '{basePrompt}' } },
    agentId: null,
    selectedModelByAgent: {},
    selectedThinkingByModel: {},
    customAgentCommand: '',
    instructionsByOperation: {},
    ...overrides
  }
}

function resolvedNaming(sourceControlAi: SourceControlAiSettings | undefined) {
  const result = resolveSourceControlAiForOperation({
    settings: { sourceControlAi },
    operation: 'conversationName'
  })
  if (!result.ok) {
    throw new Error(result.error)
  }
  return result.value.params
}

describe('withHaikuNamingDefault', () => {
  it('names chats with Claude Haiku when nothing is chosen', () => {
    const settings = withHaikuNamingDefault({ sourceControlAi: aiSettings() })
    expect(keepsAutomaticGeneration(settings, claudeChat)).toBe(true)
    const params = resolvedNaming(settings.sourceControlAi)
    expect(params.agentId).toBe('claude')
    expect(params.model).toBe('haiku')
  })

  it('works with no saved AI settings at all', () => {
    const settings = withHaikuNamingDefault({ sourceControlAi: undefined })
    expect(keepsAutomaticGeneration(settings, claudeChat)).toBe(true)
  })

  it("keeps the user's own naming agent", () => {
    const own = {
      sourceControlAi: aiSettings({
        actions: { conversationName: { commandInputTemplate: '{basePrompt}', agentId: 'codex' } }
      })
    }
    expect(withHaikuNamingDefault(own)).toBe(own)
  })

  it("keeps the user's own naming model", () => {
    const own = {
      sourceControlAi: aiSettings({
        modelOverridesByOperation: {
          conversationName: { selectedModelByAgent: { claude: 'claude-sonnet-5-5' } }
        }
      })
    }
    expect(withHaikuNamingDefault(own)).toBe(own)
  })
})
