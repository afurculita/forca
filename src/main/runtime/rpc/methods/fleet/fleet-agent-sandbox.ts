// Forca fork: agentRules.sandbox* — the macOS agent sandbox switch on this host
// (fleet/plans/agent-rules-sandbox.md, phase 2). Only a person may turn it off: an agent's own CLI
// could otherwise free itself.
import {
  AgentSandboxPass,
  AgentSandboxRead,
  AgentSandboxSet
} from '../../../../../shared/rpc-contract/fleet/fleet-agent-rules-params'
import {
  grantAgentSandboxPass,
  loadAgentSandboxSettings,
  setAgentSandboxEnabled
} from '../../../../fleet/agent-sandbox/agent-sandbox-store'
import { noteInChat } from '../../../../bots/bot-chat-status-line'
import { getStructuredAgentSessionHost } from '../../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { defineMethod, InvalidArgumentError, notShared, type RpcContext } from '../../core'

type SandboxState = { enabled: boolean; supported: boolean }

const supported = (): boolean => process.platform === 'darwin'

function assertPerson(context: RpcContext): void {
  if (!isPersonRpcCaller(context)) {
    throw new InvalidArgumentError(
      "An agent can't change the sandbox. Change it in Forca Settings > Agents."
    )
  }
}

export const FLEET_AGENT_SANDBOX_METHODS = [
  defineMethod({
    name: 'agentRules.sandbox',
    ...notShared('workspace'),
    params: AgentSandboxRead,
    handler: async (): Promise<SandboxState> => ({
      enabled: (await loadAgentSandboxSettings(true)).enabled,
      supported: supported()
    })
  }),
  defineMethod({
    name: 'agentRules.setSandbox',
    ...notShared('workspace'),
    params: AgentSandboxSet,
    handler: async (params, context): Promise<SandboxState> => {
      assertPerson(context)
      const settings = await setAgentSandboxEnabled(params.enabled)
      return { enabled: settings.enabled, supported: supported() }
    }
  }),
  defineMethod({
    // The chat's agent stops now and its next turn starts once without the sandbox. Phase 1's
    // deny rules still apply to that turn.
    name: 'agentRules.sandboxPass',
    ...notShared('workspace'),
    params: AgentSandboxPass,
    handler: async (params, context): Promise<{ ok: true }> => {
      assertPerson(context)
      await grantAgentSandboxPass(params.sessionId)
      await getStructuredAgentSessionHost()
        ?.releaseIdleSession(params.sessionId, true)
        .catch((error: unknown) => console.warn('[agent-sandbox] could not stop the agent', error))
      noteInChat(
        params.sessionId,
        'The next turn runs outside the sandbox, once. Ask the agent to try again.'
      )
      return { ok: true }
    }
  })
]
