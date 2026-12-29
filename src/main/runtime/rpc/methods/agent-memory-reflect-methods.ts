// `orca memory reflect` and Settings' "Review now": the nightly reflect, run now.
import {
  readReflectState,
  reflectSummary
} from '../../../agent-memory/agent-memory-reflect-schedule'
import { startAgentMemoryReflect } from '../../../agent-memory/agent-memory-reflect-runtime'
import { agentMemoryEnabled } from '../../../agent-memory/agent-memory-runtime'
import { defineMethod, InvalidArgumentError } from '../core'

export const AGENT_MEMORY_REFLECT_METHODS = [
  defineMethod({
    name: 'memory.reflect',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: null,
    handler: async (_params, context) => {
      const store = context.runtime.parts.host.requireStore()
      if (!agentMemoryEnabled(store)) {
        throw new InvalidArgumentError(
          'Shared memory is off. Turn it on in Settings → Experimental.'
        )
      }
      const outcome = await startAgentMemoryReflect(context.runtime, store).runNow()
      return { ...outcome, summary: reflectSummary(outcome) }
    }
  })
]

/** The last reflect, for Settings → Memory: when, its one line, and what failed. */
export async function lastAgentMemoryReflect() {
  const last = (await readReflectState()).last
  return last ? { at: last.at, summary: reflectSummary(last), failed: last.failed } : null
}
