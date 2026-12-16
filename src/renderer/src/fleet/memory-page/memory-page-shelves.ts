// Forca fork: the Memory page's shelves. You, sorted into its topics, then each project's memory,
// sorted by kind. Empty starter topics show (so the person sees where things go), except sensitive
// ones while none are kept, and a project's, which show only while the whole project is empty.
import { type BotMemoryKind, botMemoryLineKind } from '../../../../shared/bot-memory-line-kinds'
import { parseBotMemoryFacts } from '../../../../shared/bot-memory-lines'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import {
  AGENT_MEMORY_PROJECT_TOPICS,
  type AgentMemoryTopicGroup,
  groupAgentMemoryByTopic,
  projectTopicOf,
  youTopicOf
} from '../../../../shared/agent-memory/agent-memory-topics'

export type MemoryShelf = {
  key: string
  kind: 'you' | 'project'
  label: string
  topics: AgentMemoryTopicGroup[]
  factCount: number
}

export function memoryShelves(overview: AgentMemoryOverview): MemoryShelf[] {
  return overview.scopes.map((scope) => {
    const you = scope.key === 'you'
    const groups = you
      ? groupAgentMemoryByTopic(scope.text, overview.topics, youTopicOf)
      : groupAgentMemoryByTopic(scope.text, AGENT_MEMORY_PROJECT_TOPICS, (text) =>
          projectTopicOf(text)
        )
    const factCount = parseBotMemoryFacts(scope.text).length
    // An empty project shows its topics, so the first fact has somewhere to go.
    const showEmpty = (group: AgentMemoryTopicGroup): boolean =>
      you ? group.sensitive !== true || overview.private.keep : factCount === 0
    return {
      key: scope.key,
      kind: you ? 'you' : 'project',
      label: scope.label,
      topics: groups.filter((group) => group.facts.length > 0 || showEmpty(group)),
      factCount
    }
  })
}

/** "Dec 15" this year, "Dec 15, 2025" before it. */
export function memoryDayLabel(date: string | null, now = new Date()): string | null {
  if (!date) {
    return null
  }
  const day = new Date(`${date}T12:00:00`)
  if (Number.isNaN(day.getTime())) {
    return null
  }
  const sameYear = day.getFullYear() === now.getFullYear()
  return day.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' })
  })
}

/** A fact without its kind word, and a label for the kinds that speak for the person. */
export function memoryFactBody(
  text: string,
  labels: Partial<Record<BotMemoryKind, string>>
): { text: string; label: string | null } {
  const { kind } = botMemoryLineKind(text)
  const bare = kind ? text.replace(/^[A-Za-z]+(?:\s*\([^()]*\))?\s*:\s*/, '') : text
  return { text: bare, label: kind ? (labels[kind] ?? null) : null }
}
