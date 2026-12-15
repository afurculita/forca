// The Memory page's data (memory.overview), and (Forca fork) `orca memory topics`: the You topics,
// and the person's changes to them; and memory.private, the switch for health, money and family facts.
import { MemoryPrivate, MemoryTopics } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryOverview } from '../../../agent-memory/agent-memory-overview'
import {
  agentMemory,
  agentMemoryPrivate,
  agentMemoryTopics
} from '../../../agent-memory/agent-memory-runtime'
import { agentMemorySyncStatus } from '../../../agent-memory/agent-memory-sync-runtime'
import { lastAgentMemoryReflect } from './agent-memory-reflect-methods'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_TOPIC_METHODS = [
  defineMethod({
    name: 'memory.overview',
    permission: 'workspace',
    share: 'not-shared',
    params: null,
    handler: async (_params, context) => {
      const store = agentMemoryPrivate()
      const kept = (await store.text()).trim()
      const scopes = await agentMemoryOverview(context.runtime.requireStore().getRepos())
      return {
        // The page shows private facts in their You topics; only this machine has them.
        scopes: scopes.map((scope) =>
          scope.key === 'you' && kept
            ? { ...scope, text: `${scope.text.trimEnd()}\n${kept}\n` }
            : scope
        ),
        inbox: await agentMemory().inbox(),
        reflect: await lastAgentMemoryReflect(),
        sync: await agentMemorySyncStatus(),
        topics: await agentMemoryTopics().list(),
        private: { keep: await store.keeps() }
      }
    }
  }),
  defineMethod({
    name: 'memory.private',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryPrivate,
    handler: async (params, context) => {
      const store = agentMemoryPrivate()
      if (params.keep !== undefined) {
        // Keeping health and money details is the person's call alone.
        requirePerson(context, 'change whether private facts are kept')
        await store.setKeeps(params.keep)
      }
      return { keep: await store.keeps() }
    }
  }),
  defineMethod({
    name: 'memory.topics',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryTopics,
    handler: async (params, context) => {
      if (params.action !== 'set') {
        return { topics: await agentMemoryTopics().list() }
      }
      // Which topics every session reads is the person's choice, as is what a topic is called.
      requirePerson(context, 'change a memory topic')
      if (!params.id) {
        throw new InvalidArgumentError('Name the topic to change.')
      }
      const { name, about, loads } = params
      return { topics: await agentMemoryTopics().set(params.id, { name, about, loads }) }
    }
  })
]
