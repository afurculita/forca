// Forca fork (fleet/plans/start-box-results.md, step 4): which agents the agent chip offers, and
// which one it shows. Pure, so it is tested without the stores.
import { getAgentCatalog } from '@/lib/agent-catalog/agent-catalog'
import type { NewTabAgentMenuModel } from '@/lib/agent-session/launch/new-tab/new-tab-agent-menu-model'
import { listAgentMenuRows } from '../../../../shared/agent-launch/picker/agent-launch-picker-listing'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'

export type StartBoxAgent = { agent: TuiAgent; label: string }

/** The agents that start as they are on this host, in the menu's order (the default first). */
export function startBoxAgents(model: NewTabAgentMenuModel): StartBoxAgent[] {
  if (model.state !== 'settled') {
    return []
  }
  const seen = new Set<TuiAgent>()
  const agents: StartBoxAgent[] = []
  for (const row of listAgentMenuRows(model.rows)) {
    const ready =
      row.kind === 'cli' || row.kind === 'terminal' || (row.kind === 'chat' && !row.setup)
    // Custom agents have no TuiAgent id, so the chip leaves them out.
    if (ready && isTuiAgent(row.agent) && !seen.has(row.agent)) {
      seen.add(row.agent)
      agents.push({
        agent: row.agent,
        label: getAgentCatalog().find((entry) => entry.id === row.agent)?.label ?? row.agent
      })
    }
  }
  return agents
}

/** The agent the chip shows: the saved default when it is here, else the first one. */
export function startBoxCurrentAgent(
  model: NewTabAgentMenuModel,
  agents: readonly StartBoxAgent[]
): StartBoxAgent | null {
  const saved = model.state === 'settled' ? model.defaultTuiAgent : null
  return agents.find((entry) => entry.agent === saved) ?? agents[0] ?? null
}
