// Forca fork: recall. A session sees the topics it does not load as a short directory: what each
// holds, when to look, and the one command that loads it whole. And the lines of one topic, for
// `orca memory show --topic`.
import { parseBotMemoryFacts } from '../bot-memory-lines'
import {
  AGENT_MEMORY_UNSORTED_TOPIC,
  projectTopicOf,
  splitAgentMemoryTopic,
  youTopicOf
} from './agent-memory-topics'

/** A topic a session does not load: how many facts it holds, and what it is about. */
export type AgentMemoryHeldTopic = {
  topic: string
  count: number
  name?: string
  about?: string
  when?: string
}

/** The directory of held topics, one line each; '' when there are none. */
export function agentMemoryTopicDirectory(
  held: readonly AgentMemoryHeldTopic[] | undefined
): string {
  if (!held || held.length === 0) {
    return ''
  }
  const rows = held.map(({ topic, count, about, when }) => {
    const what = about ? `: ${about}` : ''
    const look = when ? `. Load it when ${when}` : ''
    return `- ${topic} (${count} ${count === 1 ? 'fact' : 'facts'})${what}${look}.`
  })
  return [
    '',
    '',
    'Topics not loaded here. Load one in full with `orca memory show --topic <topic>` before you answer anything it covers:',
    ...rows
  ].join('\n')
}

/** The fact lines of one topic in a MEMORY.md: You by tag (or kind), a project by kind word. */
export function agentMemoryTopicLines(
  memory: string,
  scope: 'you' | 'project',
  topic: string
): string[] {
  const lines = memory.split(/\r?\n/)
  return parseBotMemoryFacts(memory)
    .filter((fact) => {
      const { text, topic: tagged } = splitAgentMemoryTopic(fact.text)
      const id =
        scope === 'you'
          ? (youTopicOf(text, tagged) ?? AGENT_MEMORY_UNSORTED_TOPIC)
          : projectTopicOf(text)
      return id === topic
    })
    .map((fact) => lines[fact.line])
}
