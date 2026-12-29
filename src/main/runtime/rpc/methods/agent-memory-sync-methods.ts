// `orca memory sync` and Settings → Memory's Sync: the git sync between the person's machines.
import { MemorySync } from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryEnabled } from '../../../agent-memory/agent-memory-runtime'
import {
  agentMemorySync,
  agentMemorySyncStatus,
  kickAgentMemorySync
} from '../../../agent-memory/agent-memory-sync-runtime'
import { defineMethod, InvalidArgumentError } from '../core'
import { requirePerson } from './agent-memory-person'

export const AGENT_MEMORY_SYNC_METHODS = [
  defineMethod({
    name: 'memory.sync',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemorySync,
    handler: async (params, context) => {
      if (!agentMemoryEnabled(context.runtime.parts.host.requireStore())) {
        throw new InvalidArgumentError(
          'Shared memory is off. Turn it on in Settings → Experimental.'
        )
      }
      const sync = agentMemorySync()
      // Where the memory goes, and which machine reviews it, are the person's to choose.
      if (params.remote !== undefined || params.off) {
        requirePerson(context, 'set where the memory syncs')
        await sync.configure(params.off ? null : (params.remote ?? null))
      }
      if (params.reflectHere) {
        requirePerson(context, 'choose which machine runs the nightly review')
        await sync.reflectHere()
      }
      await sync.sync()
      // The first machine set up runs the nightly review until the person picks another.
      if (params.remote && (await agentMemorySyncStatus()).reflectHost === null) {
        await sync.reflectHere()
        await sync.sync()
      }
      kickAgentMemorySync(60_000)
      return agentMemorySyncStatus()
    }
  })
]
