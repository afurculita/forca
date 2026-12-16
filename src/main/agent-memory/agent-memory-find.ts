// The one fact a forget or replace names: matched by its words across the scopes, and when one
// fact is named in full it is the one meant, even when a longer fact holds its words too. And
// (Forca fork) one topic's facts in full, for `orca memory show --topic`.
import type { BotMemoryFact } from '../../shared/bot-memory-lines'
import { matchAgentMemoryFacts } from '../../shared/agent-memory/agent-memory-facts'
import { agentMemoryTopicLines } from '../../shared/agent-memory/agent-memory-topic-directory'
import { splitAgentMemoryTopic } from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile as memoryPath } from './agent-memory-history'
import type { AgentMemoryScope } from './agent-memory-scopes'
import type { AgentMemoryShown } from './agent-memory-shown'

export async function findOneAgentMemoryFact(
  files: AgentMemoryFiles,
  scopes: readonly AgentMemoryScope[],
  words: string
): Promise<
  | { status: 'none' }
  | { status: 'ambiguous'; lines: string[] }
  | { status: 'one'; scope: AgentMemoryScope; fact: BotMemoryFact }
> {
  const found: { scope: AgentMemoryScope; fact: BotMemoryFact }[] = []
  for (const scope of scopes) {
    const text = (await files.read(memoryPath(scope))) ?? ''
    found.push(...matchAgentMemoryFacts(text, words).map((fact) => ({ scope, fact })))
  }
  // A fact named in full is the one meant, even when a longer fact holds its words too.
  const exact = found.filter(
    ({ fact }) => splitAgentMemoryTopic(fact.text).text.toLowerCase() === words.trim().toLowerCase()
  )
  if (exact.length === 1) {
    return { status: 'one', ...exact[0] }
  }
  if (found.length === 0) {
    return { status: 'none' }
  }
  return found.length > 1
    ? { status: 'ambiguous', lines: found.map(({ fact }) => fact.text) }
    : { status: 'one', ...found[0] }
}

export async function showAgentMemoryTopic(
  files: AgentMemoryFiles,
  scope: AgentMemoryScope,
  topic: string
): Promise<AgentMemoryShown> {
  const text = (await files.read(memoryPath(scope))) ?? ''
  const kind = scope.kind === 'you' ? 'you' : 'project'
  return {
    scope: scope.key,
    label: scope.label,
    path: memoryPath(scope),
    lines: agentMemoryTopicLines(text, kind, topic),
    omitted: 0
  }
}
