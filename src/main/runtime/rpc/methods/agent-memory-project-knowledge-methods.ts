// Forca fork: memory.projectKnowledge, a project's knowledge base in its repo, for the Memory page.
// Anyone may list and read it; only the person picks the folder, or saves a decision file (Orca's
// one write in the repo, a new file it never commits).
import { MemoryProjectKnowledge } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryScopeOfKey } from '../../../agent-memory/agent-memory-overview'
import { agentMemoryProjectKnowledge } from '../../../agent-memory/agent-memory-runtime'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_PROJECT_KNOWLEDGE_METHODS = [
  defineMethod({
    name: 'memory.projectKnowledge',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryProjectKnowledge,
    handler: async (params, context) => {
      const repos = context.runtime.parts.host.requireStore().getRepos()
      const scope = agentMemoryScopeOfKey(repos, params.scopeKey)
      if (scope?.kind !== 'project') {
        throw new InvalidArgumentError('Name a project memory, like project:github.com-org-repo.')
      }
      const knowledge = agentMemoryProjectKnowledge()
      try {
        switch (params.action) {
          case 'list':
            return {
              folder: await knowledge.folderOf(scope),
              onThisMachine: Boolean(scope.repoPath),
              files: await knowledge.list(scope)
            }
          case 'read':
            return { path: params.path ?? '', text: await knowledge.read(scope, params.path ?? '') }
          case 'decide': {
            requirePerson(context, 'save a decision file in the repo')
            const { title = '', text = '' } = params
            const date = params.date ?? new Date().toISOString().slice(0, 10)
            return { path: await knowledge.saveDecision(scope, { title, text, date }) }
          }
          case 'folder':
            requirePerson(context, "change where a project's knowledge base is")
            return { folder: await knowledge.setFolder(scope, params.folder ?? '') }
        }
      } catch (error) {
        throw new InvalidArgumentError(error instanceof Error ? error.message : String(error))
      }
    }
  })
]
