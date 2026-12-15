// The Memory page's data (memory.overview), and (Forca fork) `orca memory topics`: the You topics,
// and the person's changes to them.
import { MemoryTopics } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryOverview } from '../../../agent-memory/agent-memory-overview'
import { agentMemory, agentMemoryTopics } from '../../../agent-memory/agent-memory-runtime'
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
    handler: async (_params, context) => ({
      scopes: await agentMemoryOverview(context.runtime.requireStore().getRepos()),
      inbox: await agentMemory().inbox(),
      reflect: await lastAgentMemoryReflect(),
      sync: await agentMemorySyncStatus(),
      topics: await agentMemoryTopics().list()
    })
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
