import { describe, expect, it, vi } from 'vitest'
import { agentSessionRecordFixture } from '../../native-chat/testing/agent-session-record-test-fixture'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { createStructuredAgentSessionLogger } from '../../native-chat/agent-session-wire/host/structured-agent-session-logger'
import {
  DEFAULT_CHAT_NAMING_CONFIG,
  type ChatNamingConfig
} from '../../../shared/fleet/chat-naming/chat-naming-style'
import { createRecapRetitle } from './chat-retitle-from-recap'

const SESSION = 'session-1'
const OPTED_IN = {
  sourceControlAi: { actions: { conversationName: { agentId: 'claude' } } }
}

function setup(
  options: {
    record?: Omit<Parameters<typeof agentSessionRecordFixture>[0], 'sessionId'>
    settings?: Record<string, unknown>
    config?: ChatNamingConfig
  } = {}
) {
  let record = agentSessionRecordFixture({
    sessionId: SESSION,
    conversationName: 'Asana ticket run',
    ...options.record
  })
  const setName = vi.fn(async (_id: string, name: string) => {
    record = { ...record, conversationName: name }
    return record
  })
  const onNamed = vi.fn()
  const prepare = createRecapRetitle({
    getStore: () =>
      ({
        getRecord: () => record,
        compareAndSetConversationName: setName
      }) as unknown as ReturnType<StructuredChatNamingDeps['getStore']>,
    getSettings: () => (options.settings ?? OPTED_IN) as never,
    generate: vi.fn(),
    workerTaskTitle: () => null,
    readFirstPrompt: async () => '',
    readJournalFirstPrompt: async () => '',
    onNamed,
    logger: createStructuredAgentSessionLogger(),
    getConfig: () => options.config ?? DEFAULT_CHAT_NAMING_CONFIG
  })
  return {
    prepare,
    setName,
    onNamed,
    rename: (name: string) => (record = { ...record, conversationName: name })
  }
}

describe('createRecapRetitle', () => {
  it('renames the chat with the title the recap suggests', async () => {
    const chat = setup()
    const retitle = chat.prepare(SESSION)
    expect(retitle).toMatchObject({ current: 'Asana ticket run', style: null })
    await expect(retitle?.apply('"Transfer-out repair for 535157"')).resolves.toBe(true)
    expect(chat.setName).toHaveBeenCalledWith(
      SESSION,
      'Transfer-out repair for 535157',
      'Asana ticket run',
      null
    )
    expect(chat.onNamed).toHaveBeenCalledOnce()
  })

  it('keeps the name when the recap returns the same title', async () => {
    const chat = setup()
    await expect(chat.prepare(SESSION)?.apply('Asana ticket run')).resolves.toBe(false)
    expect(chat.setName).not.toHaveBeenCalled()
  })

  it('never renames a chat the user named', () => {
    const chat = setup({ record: { conversationNameSource: 'user' } })
    expect(chat.prepare(SESSION)).toBeNull()
  })

  it('follows the rename switch and automatic naming', () => {
    expect(
      setup({ config: { ...DEFAULT_CHAT_NAMING_CONFIG, renameAfterTurns: false } }).prepare(SESSION)
    ).toBeNull()
    expect(
      setup({ settings: { ...OPTED_IN, nativeChatAutoName: false } }).prepare(SESSION)
    ).toBeNull()
  })

  it('skips the rename when the chat was renamed while the recap ran', async () => {
    const chat = setup()
    const retitle = chat.prepare(SESSION)
    chat.rename('Something else')
    await expect(retitle?.apply('Transfer-out repair')).resolves.toBe(false)
    expect(chat.setName).not.toHaveBeenCalled()
  })

  it('passes the title style and holds the short preset to its length', async () => {
    const chat = setup({ config: { ...DEFAULT_CHAT_NAMING_CONFIG, preset: 'short' } })
    const retitle = chat.prepare(SESSION)
    expect(retitle?.style).toContain('2 to 4 words')
    await retitle?.apply('Transfer-out repair migration with tests and recheck notes')
    expect(chat.setName.mock.calls[0][1].length).toBeLessThanOrEqual(40)
  })
})
