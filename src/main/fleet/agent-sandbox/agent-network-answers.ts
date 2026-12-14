// Forca fork: how the website filter answers a session, and the note it leaves when it blocks a
// site (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). Any keeper process uses these.
import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isPathInsideOrEqual } from '../../../shared/file-access/cross-platform-path'
import {
  AGENT_NETWORK_DEFAULT_SITES,
  agentNetworkAgentSites,
  decideAgentNetworkHost,
  webFetchRuleSites,
  type AgentNetworkDecision
} from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { agentRuleSetForCwd, mainCheckoutFolder } from '../agent-rules/agent-rules-for-cwd'
import { loadAgentRulesConfig } from '../agent-rules/agent-rules-store'
import type { AgentNetworkSession, BlockReason } from './agent-network-proxy-core'
import { agentNetworkDir } from './agent-network-sessions'
import { loadAgentSandboxSettings, type AgentSandboxSettings } from './agent-sandbox-store'

export const agentNetworkBlocksDir = (): string => join(agentNetworkDir(), 'blocks')

const BLOCK_REPEAT_MS = 60_000
const blocksShown = new Map<string, number>()

/** What the filter does with one session's request for `host`. */
export async function decideAgentNetworkSession(
  session: AgentNetworkSession,
  host: string
): Promise<AgentNetworkDecision> {
  const [settings, rules] = await Promise.all([loadAgentSandboxSettings(), loadAgentRulesConfig()])
  const main = session.cwd ? await mainCheckoutFolder(session.cwd).catch(() => null) : null
  const ruleSet = agentRuleSetForCwd(session.cwd, rules, main)
  return decideAgentNetworkHost(agentNetworkListsFor(settings, session, main, ruleSet), host)
}

/** Everything a session may and may not reach: defaults, its agent's hosts, the user's lists and
 *  phase 1's `WebFetch(domain:…)` rules. */
export function agentNetworkListsFor(
  settings: AgentSandboxSettings,
  session: AgentNetworkSession,
  main: string | null,
  ruleSet: ReturnType<typeof agentRuleSetForCwd>
): { allow: string[]; deny: string[] } {
  const cwd = session.cwd
  const projectSites = Object.values(settings.projectSites)
    .filter(
      (project) =>
        (cwd !== null && isPathInsideOrEqual(project.path, cwd)) ||
        (main !== null && isPathInsideOrEqual(project.path, main))
    )
    .flatMap((project) => project.sites)
  return {
    allow: [
      ...AGENT_NETWORK_DEFAULT_SITES,
      ...agentNetworkAgentSites(session.agent),
      ...settings.sites,
      ...projectSites,
      ...webFetchRuleSites([...ruleSet.all.allow, ...(ruleSet.project?.allow ?? [])])
    ],
    deny: webFetchRuleSites([...ruleSet.all.deny, ...(ruleSet.project?.deny ?? [])])
  }
}

/** Leaves a small file per blocked site; the app shows it in the chat (agent-network-blocks.ts). */
export function recordAgentNetworkBlock(
  session: AgentNetworkSession,
  host: string,
  reason: BlockReason
): void {
  if (!session.sessionId) {
    return
  }
  const key = `${session.sessionId}|${host}`
  const now = Date.now()
  if ((blocksShown.get(key) ?? 0) > now - BLOCK_REPEAT_MS) {
    return
  }
  blocksShown.set(key, now)
  if (blocksShown.size > 2_000) {
    blocksShown.clear()
  }
  // The app shows it in the chat; this process may be the daemon, so it leaves a small file.
  const event = { sessionId: session.sessionId, host, reason, at: now }
  const name = `${now}-${randomBytes(4).toString('hex')}.json`
  void mkdir(agentNetworkBlocksDir(), { recursive: true, mode: 0o700 })
    .then(() =>
      writeFile(join(agentNetworkBlocksDir(), name), JSON.stringify(event), {
        mode: 0o600
      })
    )
    .catch(() => undefined)
}
