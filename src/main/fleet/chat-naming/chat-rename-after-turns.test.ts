import { describe, expect, it, vi } from 'vitest'
import { agentSessionRecordFixture } from '../../native-chat/testing/agent-session-record-test-fixture'
import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { AgentSessionStatusSummary } from '../../../shared/agent-session/agent-session-wire'
import type { AgentSessionConversationOutline } from '../../../shared/agent-session/view/messages/agent-session-conversation-outline'
import type {
  StructuredChatNameGeneration,
  StructuredChatNamingDeps
} from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { createStructuredAgentSessionLogger } from '../../native-chat/agent-session-wire/host/structured-agent-session-logger'
import {
  DEFAULT_CHAT_NAMING_CONFIG,
  type ChatNamingConfig
} from '../../../shared/fleet/chat-naming/chat-naming-style'
import { conversationSoFar, createChatRenameAfterTurns } from './chat-rename-after-turns'

const SESSION = 'session-1'
const OPTED_IN = {
  sourceControlAi: { actions: { conversationName: { agentId: 'claude' } } }
}

function outline(messages: number, omittedEntries = 0): AgentSessionConversationOutline {
  return {
    sessionId: SESSION,
    humanMessagesOnly: true,
    cursor: { sequence: messages } as AgentSessionConversationOutline['cursor'],
    entries: Array.from({ length: messages }, (_, index) => ({
      itemId: `m${index}`,
      sequence: index,
      preview: `message ${index + 1}`,
      imageCount: 0,
      reply: `reply ${index + 1}`
    })),
    omittedEntries
  }
}

function setup(
  options: {
    messages?: number
    omittedEntries?: number
    record?: Omit<Parameters<typeof agentSessionRecordFixture>[0], 'sessionId'>
    settings?: Record<string, unknown>
    config?: ChatNamingConfig
  } = {}
) {
  let record = agentSessionRecordFixture({
    sessionId: SESSION,
    conversationName: 'First name',
    ...options.record
  })
  let messages = options.messages ?? 3
  const generate = vi.fn(
    async (_record: AgentSessionRecord, _text: string): Promise<StructuredChatNameGeneration> => ({
      name: 'Better name'
    })
  )
  const setName = vi.fn(async (_id: string, name: string) => {
    record = { ...record, conversationName: name }
    return record
  })
  const onNamed = vi.fn()
  const readOutline = vi.fn(async () => outline(messages, options.omittedEntries))
  const observe = createChatRenameAfterTurns({
    getStore: () =>
      ({
        getRecord: () => record,
        compareAndSetConversationName: setName
      }) as unknown as ReturnType<StructuredChatNamingDeps['getStore']>,
    getSettings: () => (options.settings ?? OPTED_IN) as never,
    generate,
    workerTaskTitle: () => null,
    readFirstPrompt: async () => '',
    readJournalFirstPrompt: async () => '',
    onNamed,
    logger: createStructuredAgentSessionLogger(),
    readOutline,
    getConfig: () => options.config ?? DEFAULT_CHAT_NAMING_CONFIG
  })
  const status = (value: 'working' | 'idle') =>
    observe({ sessionId: SESSION, status: value } as AgentSessionStatusSummary, {
      replay: false
    })
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  return {
    generate,
    setName,
    onNamed,
    readOutline,
    status,
    settle,
    grow: (count: number) => (messages = count),
    rename: (name: string) => (record = { ...record, conversationName: name })
  }
}

describe('createChatRenameAfterTurns', () => {
  it('renames from the whole conversation at the third message', async () => {
    const chat = setup()
    chat.status('working')
    await chat.settle()
    expect(chat.generate).toHaveBeenCalledOnce()
    expect(chat.generate.mock.calls[0][1]).toContain('User: message 3')
    expect(chat.setName).toHaveBeenCalledWith(SESSION, 'Better name', 'First name', null)
    expect(chat.onNamed).toHaveBeenCalledOnce()
  })

  it('waits until the chat reaches the mark, then renames only once', async () => {
    const chat = setup({ messages: 2 })
    chat.status('working')
    await chat.settle()
    expect(chat.generate).not.toHaveBeenCalled()
    chat.status('idle')
    chat.grow(3)
    chat.status('working')
    await chat.settle()
    chat.status('idle')
    chat.grow(4)
    chat.status('working')
    await chat.settle()
    expect(chat.generate).toHaveBeenCalledOnce()
  })

  it('reads the conversation once per turn, not on every repeated working status', async () => {
    const chat = setup({ messages: 1 })
    chat.status('working')
    chat.status('working')
    await chat.settle()
    expect(chat.readOutline).toHaveBeenCalledOnce()
  })

  it('leaves long chats first seen after a restart alone', async () => {
    const chat = setup({ messages: 12 })
    chat.status('working')
    await chat.settle()
    expect(chat.generate).not.toHaveBeenCalled()
  })

  it('never renames a chat the user named', async () => {
    const chat = setup({ record: { conversationNameSource: 'user' } })
    chat.status('working')
    await chat.settle()
    expect(chat.readOutline).not.toHaveBeenCalled()
  })

  it('stays off without a chosen naming agent, as the first name does', async () => {
    const chat = setup({ settings: {} })
    chat.status('working')
    await chat.settle()
    expect(chat.readOutline).not.toHaveBeenCalled()
  })

  it('keeps a name someone else set while the agent was naming', async () => {
    const chat = setup()
    chat.generate.mockImplementationOnce(async () => {
      chat.rename('Picked by hand')
      return { name: 'Better name' }
    })
    chat.status('working')
    await chat.settle()
    expect(chat.setName).not.toHaveBeenCalled()
  })

  it('stays off in a project that turned the rename off', async () => {
    const chat = setup({
      config: {
        ...DEFAULT_CHAT_NAMING_CONFIG,
        projects: { 'repo-1': { renameAfterTurns: false } }
      },
      record: { location: { workspaceId: 'repo-1::/work/repo' } }
    })
    chat.status('working')
    await chat.settle()
    expect(chat.readOutline).not.toHaveBeenCalled()
  })

  it('stays off when automatic chat names are off', async () => {
    const chat = setup({
      settings: { ...OPTED_IN, nativeChatAutoName: false }
    })
    chat.status('working')
    await chat.settle()
    expect(chat.readOutline).not.toHaveBeenCalled()
  })
})

describe('conversationSoFar', () => {
  it('lists each message with a shortened reply', () => {
    const text = conversationSoFar({
      ...outline(1),
      entries: [
        {
          itemId: 'a',
          sequence: 0,
          preview: 'fix login',
          imageCount: 0,
          reply: 'x'.repeat(500)
        }
      ]
    })
    expect(text).toContain('User: fix login')
    expect(text).toContain(`Agent: ${'x'.repeat(300)}…`)
  })
})
