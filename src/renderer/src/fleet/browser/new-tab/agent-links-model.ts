import { formatAgentTypeLabel } from '../../../../../shared/agent-status/presentation/agent-type-label'
import type { AgentStatusEntry } from '../../../../../shared/agent-status/contracts/agent-status-types'
import { ownWorkspaceEntries } from '../../../lib/workspace/ownership/own-workspace-entries'

/** A URL an agent printed in its terminal or opened in a browser tab. */
export type FleetAgentLink = {
  url: string
  at: number
  /** The agent's name, e.g. "Claude Code"; null when the agent is not known. */
  agent: string | null
  source: 'printed' | 'opened'
}

export const MAX_AGENT_LINKS_PER_WORKSPACE = 30

function sameUrl(a: string, b: string): boolean {
  const key = (url: string): string => url.trim().replace(/\/+$/, '').toLowerCase()
  return key(a) === key(b)
}

/** Newest first; a repeated URL moves to the top instead of showing twice. */
export function addAgentLink(
  links: readonly FleetAgentLink[],
  link: FleetAgentLink
): FleetAgentLink[] {
  return [link, ...links.filter((existing) => !sameUrl(existing.url, link.url))].slice(
    0,
    MAX_AGENT_LINKS_PER_WORKSPACE
  )
}

type StatusLike = Pick<
  AgentStatusEntry,
  'paneKey' | 'tabId' | 'worktreeId' | 'agentType' | 'updatedAt'
>

/**
 * The agent running in the terminal that owns `ptyId`, or null when that terminal runs no agent
 * (a plain shell's URLs are not "links from agents").
 */
export function agentForTerminal(input: {
  ptyId: string
  ptyIdsByTabId: Readonly<Record<string, readonly string[]>>
  statuses: Iterable<StatusLike>
}): string | null {
  const tabId = ownWorkspaceEntries(input.ptyIdsByTabId).find(([, ptyIds]) =>
    ptyIds.includes(input.ptyId)
  )?.[0]
  if (!tabId) {
    return null
  }
  let best: StatusLike | null = null
  for (const status of input.statuses) {
    const inTab = status.tabId === tabId || status.paneKey.startsWith(`${tabId}:`)
    if (inTab && (!best || status.updatedAt > best.updatedAt)) {
      best = status
    }
  }
  return best ? formatAgentTypeLabel(best.agentType) : null
}

/** The agent most recently active in a workspace: who asked for a tab the CLI opened. */
export function latestAgentInWorkspace(
  worktreeId: string,
  statuses: Iterable<StatusLike>
): string | null {
  let best: StatusLike | null = null
  for (const status of statuses) {
    if (status.worktreeId === worktreeId && (!best || status.updatedAt > best.updatedAt)) {
      best = status
    }
  }
  return best ? formatAgentTypeLabel(best.agentType) : null
}

/** Keeps only well-formed entries from saved data. */
export function parseAgentLinks(value: unknown): Record<string, FleetAgentLink[]> {
  if (!value || typeof value !== 'object') {
    return {}
  }
  const result: Record<string, FleetAgentLink[]> = {}
  for (const [worktreeId, list] of Object.entries(value)) {
    if (!Array.isArray(list)) {
      continue
    }
    const links = list.flatMap((raw): FleetAgentLink[] => {
      if (
        !raw ||
        typeof raw !== 'object' ||
        !('url' in raw && typeof raw.url === 'string') ||
        !('at' in raw && typeof raw.at === 'number')
      ) {
        return []
      }
      const agent = 'agent' in raw && typeof raw.agent === 'string' ? raw.agent : null
      const source = 'source' in raw && raw.source === 'opened' ? 'opened' : 'printed'
      return [{ url: raw.url, at: raw.at, agent, source }]
    })
    if (links.length > 0) {
      result[worktreeId] = links.slice(0, MAX_AGENT_LINKS_PER_WORKSPACE)
    }
  }
  return result
}
