// Forca fork: memory.projectKnowledge, a project's knowledge base in its repo, for the Memory page.
// Anyone may list and read it; only the person picks the folder. Orca never writes in the repo.
import { MemoryProjectKnowledge } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryScopeOfKey } from '../../../agent-memory/agent-memory-overview'
import { agentMemoryProjectKnowledge } from '../../../agent-memory/agent-memory-runtime'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_PROJECT_KNOWLEDGE_METHODS = [
  defineMethod({
    name: 'memory.projectKnowledge',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryProjectKnowledge,
    handler: async (params, context) => {
      const repos = context.runtime.requireStore().getRepos()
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
