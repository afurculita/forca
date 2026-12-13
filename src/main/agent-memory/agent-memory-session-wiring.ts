// Adds the shared memory to every chat the bot wiring leaves alone: its section at the end of the
// chat's instructions, and Claude's own auto-memory switched off beside it.
import type { StructuredAgentSessionRuntimeDeps } from '../runtime/agent-session/installation/structured-agent-session-runtime-contract'
import {
  type AgentMemoryStore,
  agentMemorySessionEnv,
  agentMemorySessionInstructions,
  withAgentMemorySection
} from './agent-memory-runtime'

type SessionHooks = Required<
  Pick<StructuredAgentSessionRuntimeDeps, 'resolveSessionInstructions' | 'resolveSessionEnv'>
>

export function withSharedAgentMemory<W extends SessionHooks>(
  wiring: W,
  store: () => AgentMemoryStore
): W {
  return {
    ...wiring,
    resolveSessionInstructions: async (record, launchDirectory, linkedSkills, eachStart) =>
      withAgentMemorySection(
        await wiring.resolveSessionInstructions(record, launchDirectory, linkedSkills, eachStart),
        await agentMemorySessionInstructions(store(), record, launchDirectory)
      ),
    resolveSessionEnv: async (record) => ({
      ...(await wiring.resolveSessionEnv(record)),
      ...agentMemorySessionEnv(store(), record)
    })
  }
}
