// Forca fork: a Claude chat forks into another workspace on the same host, and its copy is told both
// folders (fleet/plans/chat-worktrees.md, moving a started chat).
import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { AGENT_JOURNAL_THREAD_SCOPE } from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import { agentJournalItemKey } from '../../../../../shared/agent-session/journal/agent-session-journal-item-key'
import { resolveStructuredAgentSessionForkIntent } from '../../acquisition/structured-agent-session-fork-intent'
import type { StructuredAgentSessionConversationCopyInput } from '../../providers/structured-agent-session-conversation-copy-input'
import {
  createQueuedMessageTestRig,
  type QueuedMessageTestRig
} from './structured-agent-session-queued-message-rig.test-fixture'
import {
  HOST_TEST_SESSION as SESSION,
  hostTestOperationId
} from './structured-agent-session-host-test-data.test-fixture'

const FOLDERS: Record<string, string> = { parent: '/fixture/app' }

let rig: QueuedMessageTestRig | undefined
afterEach(async () => {
  await rig?.dispose()
  rig = undefined
})

async function chatWithOneReply(copies: StructuredAgentSessionConversationCopyInput[]) {
  rig = await createQueuedMessageTestRig({
    agent: 'claude',
    restartable: true,
    hostDeps: {
      resolveWorkspacePath: async (id: string) => FOLDERS[id] ?? '/fixture/app-chat-ab12'
    },
    wrapAdapter: (adapter) => ({
      ...adapter,
      copyConversation: async (input) => {
        copies.push(input)
        return { sessionId: 'fixture-moved-copy' }
      }
    })
  })
  const current = rig
  const sent = await current.workingSend()
  const nativeId = current.store.requireWritableRecord(SESSION).providerHandleChain.at(-1)!
    .handle.nativeId
  const reply = { provider: 'claude', sessionId: nativeId, uuid: 'first' } as const
  current
    .providerEvents()
    .appendItem(
      reply,
      { kind: 'message', role: 'assistant', blocks: [{ type: 'text', text: 'DONE' }] },
      { turnScope: AGENT_JOURNAL_THREAD_SCOPE }
    )
  await current.host.flushStreamedEvents(SESSION)
  await current.settleAccepted(sent, 'first')
  return { current, throughItemId: agentJournalItemKey(reply) }
}

function forkInto(
  current: QueuedMessageTestRig,
  throughItemId: string,
  workspaceId: string,
  executionHostId?: string
) {
  const record = current.store.requireWritableRecord(SESSION)
  return resolveStructuredAgentSessionForkIntent({
    host: current.host,
    agent: 'claude',
    location: {
      ...record.location,
      workspaceId,
      ...(executionHostId ? { executionHostId: executionHostId as never } : {})
    },
    forkFrom: { sessionId: SESSION, throughItemId },
    envelope: { sessionId: randomUUID(), clientOperationId: hostTestOperationId() }
  })
}

describe('forking a chat into another workspace', () => {
  it('copies the conversation for the other workspace and names both folders', async () => {
    const copies: StructuredAgentSessionConversationCopyInput[] = []
    const { current, throughItemId } = await chatWithOneReply(copies)
    const intent = await forkInto(current, throughItemId, 'parent')
    expect(intent.adopt?.providerHandle.nativeId).toBe('fixture-moved-copy')
    expect(intent.location.workspaceId).toBe('parent')
    expect(copies).toHaveLength(1)
    expect(copies[0]).toMatchObject({ targetDirectory: '/fixture/app' })
    expect(copies[0]!.sourceDirectory).toBeTruthy()
    expect(copies[0]!.sourceDirectory).not.toBe('/fixture/app')
  })

  it('keeps a fork in its own workspace free of folder hints', async () => {
    const copies: StructuredAgentSessionConversationCopyInput[] = []
    const { current, throughItemId } = await chatWithOneReply(copies)
    const workspaceId = current.store.requireWritableRecord(SESSION).location.workspaceId
    await forkInto(current, throughItemId, workspaceId)
    expect(copies[0]?.targetDirectory).toBeUndefined()
  })

  it('still refuses a fork onto another host', async () => {
    const copies: StructuredAgentSessionConversationCopyInput[] = []
    const { current, throughItemId } = await chatWithOneReply(copies)
    await expect(forkInto(current, throughItemId, 'parent', 'runtime:elsewhere')).rejects.toThrow()
    expect(copies).toHaveLength(0)
  })
})
