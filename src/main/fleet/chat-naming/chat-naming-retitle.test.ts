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
import { agentReplyTexts } from './chat-retitle-replies'
import type { AgentJournalRenderItem } from '../../../shared/agent-session/journal/agent-session-journal-types'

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
  it('is empty for a one-message chat the agent has not answered, so the first message is used', () => {
    expect(conversationForRetitle(outline(1, ''))).toBe('')
  })

  it('uses the reply of a one-message chat, so a bare command is not the whole story', () => {
    const text = conversationForRetitle({
      ...outline(1),
      entries: [
        {
          itemId: 'm0',
          sequence: 0,
          preview: '/ticket https://app.asana.com/1/2/task/3',
          imageCount: 0,
          reply:
            'Deploy 1 is done. The per-name status writes no longer send the whole import back.'
        }
      ]
    })
    expect(text).toContain('User: /ticket https://app.asana.com/1/2/task/3')
    expect(text).toContain('Agent: Deploy 1 is done. The per-name status writes')
    expect(text).toContain('only a command or a link')
  })

  it('keeps the first message and the latest turns that fit', () => {
    const text = conversationForRetitle(outline(40, 'x'.repeat(200)), 1500)
    expect(text.length).toBeLessThanOrEqual(1500)
    expect(text).toContain('User: message 1\n')
    expect(text).toContain('User: message 40')
    expect(text).not.toContain('User: message 2\n')
  })
})

describe('conversationForRetitle with full replies', () => {
  it('sends the agent replies in full, not cut to the outline preview', () => {
    const long = `The bulk-import status writes ${'x'.repeat(600)} end`
    const text = conversationForRetitle(outline(1, 'short'), 3000, ['first reply', long])
    expect(text).toContain('User: message 1')
    expect(text).toContain(`Agent: ${long}`)
    expect(text).toContain('Agent: first reply')
    expect(text).not.toContain('Agent: short')
  })

  it('keeps the newest replies within the limit and always keeps the newest one', () => {
    const replies = ['old '.repeat(300), 'mid '.repeat(300), `newest ${'n'.repeat(2000)}`]
    const text = conversationForRetitle(outline(2), 1500, replies)
    expect(text.length).toBeLessThanOrEqual(1500)
    expect(text).toContain('Agent: newest')
    expect(text).not.toContain('old old')
  })
})

describe('agentReplyTexts', () => {
  const item = (
    role: 'user' | 'assistant',
    text: string,
    agentId?: string
  ): AgentJournalRenderItem => ({
    itemId: text,
    revision: 1,
    sequence: 1,
    observedAt: 1,
    ...(agentId ? { agentId } : {}),
    body: { kind: 'message', role, blocks: [{ type: 'text', text }] }
  })

  it('keeps the chat agent prose and drops user messages, subagents and code', () => {
    const texts = agentReplyTexts([
      item('user', '/ticket link'),
      item('assistant', 'Fixed the **slow** writes.\n```ts\nconst a = 1\n```\nDone.'),
      item('assistant', 'subagent notes', 'agent-1')
    ])
    expect(texts).toEqual(['Fixed the slow writes. Done.'])
  })
})

describe('withConversationRetitle', () => {
  const record = agentSessionRecordFixture({ sessionId: SESSION })

  it('hands the conversation to a name the user asks for again', async () => {
    const retitle = withConversationRetitle(deps(record), async () => outline(3))
    const text = await retitle.readJournalFirstPrompt(SESSION)
    expect(text).toContain('User: message 3')
  })

  it('uses the full replies it reads', async () => {
    const retitle = withConversationRetitle(
      deps(record),
      async () => outline(1),
      async () => ['Moved the import inputs to their own collection.']
    )
    expect(await retitle.readJournalFirstPrompt(SESSION)).toContain(
      'Agent: Moved the import inputs to their own collection.'
    )
  })

  it('falls back to the outline replies when the full read fails', async () => {
    const retitle = withConversationRetitle(
      deps(record),
      async () => outline(2, 'outline reply'),
      async () => {
        throw new Error('not indexed')
      }
    )
    expect(await retitle.readJournalFirstPrompt(SESSION)).toContain('Agent: outline reply')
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
