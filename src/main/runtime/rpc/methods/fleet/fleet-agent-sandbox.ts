// Forca fork: agentRules.sandbox* — the macOS agent sandbox switch on this host
// (fleet/plans/agent-rules-sandbox.md, phase 2). Only a person may turn it off: an agent's own CLI
// could otherwise free itself.
import {
  AgentSandboxRead,
  AgentSandboxSet
} from '../../../../../shared/rpc-contract/fleet/fleet-agent-rules-params'
import {
  loadAgentSandboxSettings,
  setAgentSandboxEnabled
} from '../../../../fleet/agent-sandbox/agent-sandbox-store'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { defineMethod, InvalidArgumentError, notShared } from '../../core'

type SandboxState = { enabled: boolean; supported: boolean }

const supported = (): boolean => process.platform === 'darwin'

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
      if (!isPersonRpcCaller(context)) {
        throw new InvalidArgumentError(
          "An agent can't change the sandbox. Change it in Forca Settings > Agents."
        )
      }
      const settings = await setAgentSandboxEnabled(params.enabled)
      return { enabled: settings.enabled, supported: supported() }
    }
  })
]
