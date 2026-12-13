import { describe, expect, it, vi } from 'vitest'
import { agentSessionRecordFixture } from '../../native-chat/testing/agent-session-record-test-fixture'
import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { AgentSessionConversationOutline } from '../../../shared/agent-session/view/messages/agent-session-conversation-outline'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import type { StructuredAgentSessionConversationNaming } from '../../native-chat/agent-session-wire/host/structured-agent-session-host-types'
import { createStructuredAgentSessionLogger } from '../../native-chat/agent-session-wire/host/structured-agent-session-logger'
import {
  conversationForRetitle,
  withChatRenameAfterTurns,
  withConversationRetitle
} from './chat-rename-after-turns'

const SESSION = 'session-1'

function outline(messages: number, reply = 'ok'): AgentSessionConversationOutline {
  return {
    sessionId: SESSION,
    humanMessagesOnly: true,
    cursor: { epoch: 'e1', sequence: messages },
    entries: Array.from({ length: messages }, (_, index) => ({
      itemId: `m${index}`,
      sequence: index,
      preview: `message ${index + 1}`,
      imageCount: 0,
      reply
    })),
    omittedEntries: 0
  }
}

function deps(record: AgentSessionRecord, autoName = true): StructuredChatNamingDeps {
  return {
    getStore: () => ({
      getRecord: () => record,
      compareAndSetConversationName: async () => record,
      setUserConversationName: async () => ({ record, applied: true, changed: true })
    }),
    getSettings: () => ({
      nativeChatAutoName: autoName,
      sourceControlAi: undefined,
      antigravityChatNaming: false
    }),
    readFirstPrompt: async () => 'first message',
    readJournalFirstPrompt: async () => 'first message',
    workerTaskTitle: () => null,
    generate: async () => ({ name: 'New name' }),
    onNamed: () => {},
    logger: createStructuredAgentSessionLogger()
  }
}

describe('conversationForRetitle', () => {
  it('is empty for a one-message chat, so the first message is used', () => {
    expect(conversationForRetitle(outline(1))).toBe('')
  })

  it('keeps the first message and the latest turns that fit', () => {
    const text = conversationForRetitle(outline(40, 'x'.repeat(200)), 1500)
    expect(text.length).toBeLessThanOrEqual(1500)
    expect(text).toContain('User: message 1\n')
    expect(text).toContain('User: message 40')
    expect(text).not.toContain('User: message 2\n')
  })
})

describe('withConversationRetitle', () => {
  const record = agentSessionRecordFixture({ sessionId: SESSION })

  it('hands the conversation to a name the user asks for again', async () => {
    const retitle = withConversationRetitle(deps(record), async () => outline(3))
    const text = await retitle.readJournalFirstPrompt(SESSION)
    expect(text).toContain('User: message 3')
  })

  it('falls back to the first message when the outline is missing', async () => {
    const retitle = withConversationRetitle(deps(record), async () => null)
    expect(await retitle.readJournalFirstPrompt(SESSION)).toBe('first message')
  })
})

describe('re-title of a chat the user named', () => {
  function wrapped(record: AgentSessionRecord, autoName = true) {
    const regenerate = vi.fn((_sessionId: string) => true)
    const setUserName = vi.fn<StructuredAgentSessionConversationNaming['setUserName']>(
      async () => ({ name: record.conversationName ?? null, applied: true })
    )
    const handler = Object.assign(() => {}, { regenerate, setUserName })
    const naming = withChatRenameAfterTurns(() => handler, deps(record, autoName))
    return { naming, regenerate, setUserName }
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

  it('runs upstream naming directly for a chat Orca named', () => {
    const { naming, regenerate, setUserName } = wrapped(
      agentSessionRecordFixture({ sessionId: SESSION, conversationName: 'Seed' })
    )
    expect(naming.regenerate(SESSION)).toBe(true)
    expect(regenerate).toHaveBeenCalledWith(SESSION)
    expect(setUserName).not.toHaveBeenCalled()
  })

  it('hands a typed name back to Orca, which names the chat again', async () => {
    const { naming, regenerate, setUserName } = wrapped(
      agentSessionRecordFixture({
        sessionId: SESSION,
        conversationName: 'My name',
        conversationNameSource: 'user'
      })
    )
    expect(naming.regenerate(SESSION)).toBe(true)
    await settle()
    expect(setUserName).toHaveBeenCalledWith(SESSION, 'My name', 'release')
    // Releasing starts naming on its own while automatic naming is on.
    expect(regenerate).not.toHaveBeenCalled()
  })

  it('still names the chat when automatic naming is off', async () => {
    const { naming, regenerate } = wrapped(
      agentSessionRecordFixture({
        sessionId: SESSION,
        conversationName: 'My name',
        conversationNameSource: 'user'
      }),
      false
    )
    naming.regenerate(SESSION)
    await settle()
    expect(regenerate).toHaveBeenCalledWith(SESSION)
  })
})
