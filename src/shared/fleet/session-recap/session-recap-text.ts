// Forca fork: small text helpers shared by the recap strip and the sidebar peek.
import {
  SESSION_RECAP_MAIN_AGENT,
  type SessionRecapFacts,
  type SessionRecapSummary
} from './session-recap-types'

export type SessionRecapState = 'working' | 'needs-you' | 'stopped'

/** The chat's state for the dot: waiting on the user wins over working. */
export function sessionRecapState(
  facts: Pick<SessionRecapFacts, 'working'> | undefined,
  waitingOnUser: boolean
): SessionRecapState {
  return waitingOnUser ? 'needs-you' : facts?.working ? 'working' : 'stopped'
}

/** The color (1–5) of an agent: the main agent is 1, subagents take 2–5 in roster order. */
export function sessionRecapAgentColor(facts: SessionRecapFacts, agentId: string): number {
  if (agentId === SESSION_RECAP_MAIN_AGENT) {
    return 1
  }
  const index = facts.agents.findIndex((agent) => agent.id === agentId)
  return index === -1 ? 1 : 2 + (index % 4)
}

/** "a/b/c.ts" inside `root`; outside it, the path with the home folder as "~/". */
export function sessionRecapShownPath(path: string, root: string | null): string {
  const base = root ? (root.endsWith('/') ? root : `${root}/`) : null
  if (base && path.startsWith(base)) {
    return path.slice(base.length)
  }
  // A file outside the chat's folder: the home folder is noise, so it reads as ~/.
  return path.replace(/^\/(?:Users|home)\/[^/]+\//, '~/')
}

export function sessionRecapMarkdown(
  title: string,
  facts: SessionRecapFacts,
  summary: SessionRecapSummary | null,
  root: string | null,
  /** Goals the chat worked on (fleet/plans/work-tracking.md, phase C). */
  work: readonly { name: string; line: string }[] = []
): string {
  const lines = [`## ${title}`, '']
  if (summary) {
    lines.push(summary.headline, '')
    if (summary.goal) {
      lines.push(`**Goal:** ${summary.goal}`, '')
    }
    if (summary.needsYou) {
      lines.push(`**Needs you:** ${summary.needsYou}`, '')
    }
    if (summary.done.length) {
      lines.push('**Done**', ...summary.done.map((item) => `- ${item}`), '')
    }
    if (summary.problems?.length) {
      lines.push('**Problems**', ...summary.problems.map((item) => `- ${item}`), '')
    }
    if (summary.now) {
      lines.push(`**Now:** ${summary.now}`, '')
    }
  }
  if (work.length) {
    lines.push('**Work**', ...work.map((goal) => `- ${goal.name}: ${goal.line}`), '')
  }
  lines.push(`**Files changed** (${facts.files.length}, +${facts.added} −${facts.removed})`)
  lines.push(
    ...facts.files.map(
      (file) =>
        `- \`${sessionRecapShownPath(file.path, root)}\` +${file.added} −${file.removed}${file.deleted ? ' (deleted)' : ''}`
    )
  )
  if (facts.agents.length) {
    lines.push('', `**Subagents** (${facts.agents.length})`)
    lines.push(...facts.agents.map((agent) => `- ${agent.name}: ${agent.job} (${agent.state})`))
  }
  return lines.join('\n')
}

/** "just now", "4 min ago", "2 h ago", "3 d ago". English; callers translate the units. */
export function sessionRecapAge(
  at: number,
  now: number
): { unit: 'now' | 'min' | 'h' | 'd'; n: number } {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000)
  if (minutes < 1) {
    return { unit: 'now', n: 0 }
  }
  if (minutes < 60) {
    return { unit: 'min', n: minutes }
  }
  const hours = Math.floor(minutes / 60)
  return hours < 24 ? { unit: 'h', n: hours } : { unit: 'd', n: Math.floor(hours / 24) }
}
