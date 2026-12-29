// Forca fork: memory.importFiles, the Memory page's Import view. Finding the instruction files is
// a read; queuing anything into the inbox needs the person, since it reads their files.
import { MemoryImportFiles } from '../../../../shared/rpc-contract/agent-memory-params'
import {
  findAgentMemoryFiles,
  importAgentMemoryFiles,
  importAgentMemoryPickedFile,
  importClaudeExport,
  importPastedMemory
} from '../../../agent-memory/agent-memory-file-import-run'
import { agentMemory } from '../../../agent-memory/agent-memory-runtime'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_IMPORT_FILES_METHODS = [
  defineMethod({
    name: 'memory.importFiles',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryImportFiles,
    handler: async (params, context) => {
      const known = { repos: context.runtime.parts.host.requireStore().getRepos() }
      if (params.action === 'find') {
        return { files: await findAgentMemoryFiles(known) }
      }
      requirePerson(context, 'import files into memory')
      try {
        switch (params.action) {
          case 'files':
            return await importAgentMemoryFiles(agentMemory(), known, params.paths ?? [])
          case 'file':
            return await importAgentMemoryPickedFile(agentMemory(), known, {
              name: params.name ?? 'file',
              text: params.text ?? '',
              scopeKey: params.scopeKey ?? 'you'
            })
          case 'claude':
            return await importClaudeExport(agentMemory(), {
              name: params.name ?? 'export.zip',
              data: Buffer.from(params.data ?? '', 'base64')
            })
          case 'paste':
            return await importPastedMemory(agentMemory(), {
              text: params.text ?? '',
              from: params.from ?? 'other'
            })
        }
      } catch (error) {
        throw new InvalidArgumentError(error instanceof Error ? error.message : String(error))
      }
    }
  })
]
