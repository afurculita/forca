// Forca fork: memory.knowledge, the general knowledge base's notes. Anyone may list and read them;
// only the person writes or deletes one, from the Memory page.
import { MemoryKnowledge } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryKnowledge } from '../../../agent-memory/agent-memory-runtime'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_KNOWLEDGE_METHODS = [
  defineMethod({
    name: 'memory.knowledge',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryKnowledge,
    handler: async (params, context) => {
      const knowledge = agentMemoryKnowledge()
      const named = (): string => {
        if (!params.name) {
          throw new InvalidArgumentError('Name the note.')
        }
        return params.name
      }
      try {
        switch (params.action) {
          case 'list':
            return { notes: await knowledge.list() }
          case 'search':
            return { matches: await knowledge.search(params.query ?? '') }
          case 'read':
            return { name: named(), text: (await knowledge.read(named())) ?? '' }
          case 'write': {
            requirePerson(context, 'change a knowledge note')
            const { name, title, text = '' } = params
            return { name: await knowledge.write({ name, title, text }) }
          }
          case 'delete':
            requirePerson(context, 'delete a knowledge note')
            await knowledge.remove(named())
            return { name: named() }
        }
      } catch (error) {
        if (error instanceof InvalidArgumentError) {
          throw error
        }
        throw new InvalidArgumentError(error instanceof Error ? error.message : String(error))
      }
    }
  })
]
