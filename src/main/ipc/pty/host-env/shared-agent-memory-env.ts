import { CLAUDE_AUTO_MEMORY_OFF_ENV } from '../../../../shared/agent-memory/agent-memory-claude-env'
import type { BuildPtyHostEnvOptions } from './types'

/** Shared agent memory reaches Claude in this terminal through Orca's hooks, so Claude's own
 *  auto-memory stays off; without hooks Claude keeps its own. */
export function applySharedAgentMemoryEnv(
  env: Record<string, string>,
  opts: Pick<BuildPtyHostEnvOptions, 'sharedAgentMemory' | 'agentStatusHooksEnabled'>
): void {
  if (opts.sharedAgentMemory && opts.agentStatusHooksEnabled) {
    env[CLAUDE_AUTO_MEMORY_OFF_ENV] = '1'
  }
}
