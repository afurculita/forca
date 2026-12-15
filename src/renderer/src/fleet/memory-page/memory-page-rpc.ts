// Forca fork: the Memory page's calls beyond Settings → Memory's: adding into a topic, and the
// person's changes to a topic, and the switch for health, money and family facts.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type {
  AgentMemoryTopic,
  AgentMemoryTopicLoads
} from '../../../../shared/agent-memory/agent-memory-topics'

const LOCAL = { kind: 'local' } as const

export const memoryPageRpc = {
  add: (scopeKey: string, fact: string, into: { topic?: string; kind?: string }) =>
    callRuntimeRpc(LOCAL, 'memory.add', { scopeKey, fact, ...into }),
  setTopic: (
    id: string,
    change: { name?: string; about?: string; loads?: AgentMemoryTopicLoads }
  ) =>
    callRuntimeRpc<{ topics: AgentMemoryTopic[] }>(LOCAL, 'memory.topics', {
      action: 'set',
      id,
      ...change
    }),
  /** Keep health, money and family facts, on this machine only. */
  setPrivate: (keep: boolean) =>
    callRuntimeRpc<{ keep: boolean }>(LOCAL, 'memory.private', { keep })
}
