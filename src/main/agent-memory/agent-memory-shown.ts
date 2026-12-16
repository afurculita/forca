// What a session loads of one scope's MEMORY.md: the lines up to the cap, minus (Forca fork) the
// facts of topics read only by search, which are counted so the agent knows to look for them. You
// facts are read rules first, then topic by topic, so the cap drops the least useful facts.
import { loadedBotMemoryLines } from '../../shared/bot-memory-lines'
import { AGENT_MEMORY_LOADED_LINE_CAP } from '../../shared/agent-memory/agent-memory-facts'
import type { ProjectKnowledgeIndex } from '../../shared/agent-memory/agent-memory-project-knowledge'
import type { AgentMemoryHeldTopic } from '../../shared/agent-memory/agent-memory-topic-directory'
import { orderForSession } from '../../shared/agent-memory/agent-memory-topic-sort'
import { linesForSession } from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile as memoryPath } from './agent-memory-history'
import type { AgentMemoryScope } from './agent-memory-scopes'

export type AgentMemoryShown = {
  scope: string
  label: string
  path: string
  lines: string[]
  omitted: number
  /** Forca fork: facts left out because their topic is read only by search, per topic id. */
  held?: AgentMemoryHeldTopic[]
  /** Forca fork: the project's knowledge base in its repo, as a short index. */
  knowledge?: ProjectKnowledgeIndex
}

export async function shownScope(
  files: AgentMemoryFiles,
  scope: AgentMemoryScope,
  askedTopics?: () => Promise<ReadonlySet<string>>,
  /** Forca fork: the You topics' ids in the order a session reads them. */
  topicOrder?: () => Promise<readonly string[]>
): Promise<AgentMemoryShown> {
  const text = (await files.read(memoryPath(scope))) ?? ''
  const asked = scope.kind === 'you' && askedTopics ? await askedTopics() : new Set<string>()
  // An absent file reads as one blank line otherwise.
  const all = text.trim() === '' ? [] : text.trimEnd().split(/\r?\n/)
  const session = linesForSession(all, asked)
  if (scope.kind === 'you' && topicOrder) {
    session.lines = orderForSession(session.lines, await topicOrder())
  }
  const { lines, omitted } =
    session.lines.length === 0
      ? { lines: [], omitted: 0 }
      : loadedBotMemoryLines(session.lines.join('\n'), AGENT_MEMORY_LOADED_LINE_CAP)
  const held = [...session.held].map(([topic, count]) => ({ topic, count }))
  return {
    scope: scope.key,
    label: scope.label,
    path: memoryPath(scope),
    lines,
    omitted,
    ...(held.length > 0 ? { held } : {})
  }
}
