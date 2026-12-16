// Forca fork: topics group the facts of a memory scope ("Working style", "Career", "Lessons").
// A You fact names its topic at the end of its text (" · topic: career"), before Orca's
// " · from: " source, so the line keeps its topic through sync, history, archive and export.
// Project facts take their topic from their kind word; their decisions belong in the knowledge base.
import { type BotMemoryKind, botMemoryLineKind } from '../bot-memory-line-kinds'
import { parseBotMemoryFacts } from '../bot-memory-lines'

/** Always: every session reads the topic. Asked: only a search finds it, so it costs no tokens. */
export type AgentMemoryTopicLoads = 'always' | 'asked'

export type AgentMemoryTopic = {
  id: string
  name: string
  /** One line on what belongs here; the nightly review may write a fresher summary. */
  about: string
  loads: AgentMemoryTopicLoads
  /** Health, money, family: kept only when the person allows it, never synced or mirrored. */
  sensitive?: boolean
  /** When an agent should load a topic it does not see up front ("a recruiter or CV comes up"). */
  when?: string
}

/** The fixed starter set for You. Agents add a topic only when none of these fits. */
export const AGENT_MEMORY_YOU_TOPICS: readonly AgentMemoryTopic[] = [
  {
    id: 'profile',
    name: 'Profile',
    about: 'Who the person is, their role and work',
    loads: 'always'
  },
  {
    id: 'working-style',
    name: 'Working style',
    about: 'How they like replies, language and ways of working',
    loads: 'always'
  },
  { id: 'rules', name: 'Rules', about: 'Hard always and never rules', loads: 'always' },
  {
    id: 'tools-setup',
    name: 'Tools & setup',
    about: 'Machines, command-line tools, accounts and signing',
    loads: 'always'
  },
  {
    id: 'career',
    name: 'Career',
    about: 'CV facts, jobs and recruiters',
    loads: 'asked',
    when: 'a job, recruiter, interview, CV, LinkedIn, rate or contract comes up'
  },
  {
    id: 'life',
    name: 'Life',
    about: 'Home, food, sport, travel, hobbies',
    loads: 'asked',
    when: 'plans, places, food, sport or anything outside work comes up'
  },
  {
    id: 'health',
    name: 'Health',
    about: 'Health details',
    loads: 'asked',
    sensitive: true,
    when: 'food, exercise, appointments or anything about their health matters'
  },
  {
    id: 'money',
    name: 'Money',
    about: 'Money and finances',
    loads: 'asked',
    sensitive: true,
    when: 'prices, budgets, invoices, taxes, pay or buying something comes up'
  },
  {
    id: 'family',
    name: 'Family',
    about: 'Family and relationships',
    loads: 'asked',
    sensitive: true,
    when: 'family, a partner, children or personal dates come up'
  }
]

/** Forca fork: the topics kept apart, on this machine only, when the person allows it. */
export const AGENT_MEMORY_SENSITIVE_TOPICS: ReadonlySet<string> = new Set(
  AGENT_MEMORY_YOU_TOPICS.filter((topic) => topic.sensitive === true).map((topic) => topic.id)
)

/** Project memory's topics, one per kind of line. */
export const AGENT_MEMORY_PROJECT_TOPICS: readonly AgentMemoryTopic[] = [
  {
    id: 'conventions',
    name: 'Conventions',
    about: 'Rules for working in this repo',
    loads: 'always'
  },
  { id: 'lessons', name: 'Lessons', about: 'What went wrong and how to avoid it', loads: 'always' },
  { id: 'facts', name: 'Facts', about: 'Where things are and how they work', loads: 'always' },
  {
    id: 'decisions',
    name: 'Decisions',
    about: 'What was decided; moves to the knowledge base',
    loads: 'always'
  }
]

/** Facts with no topic yet: the nightly review sorts them. */
export const AGENT_MEMORY_UNSORTED_TOPIC = 'unsorted'

const TOPIC_TAIL = /\s+\u00b7\s+topic:\s*([a-z0-9][a-z0-9-]{0,39})\s*$/i

/** A slug for a topic name: "Tools & setup" → "tools-setup". */
export function agentMemoryTopicId(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

/** A fact's text without its topic tag, and the topic it names. */
export function splitAgentMemoryTopic(text: string): { text: string; topic: string | null } {
  const tagged = TOPIC_TAIL.exec(text)
  return tagged
    ? { text: text.slice(0, tagged.index).trimEnd(), topic: tagged[1].toLowerCase() }
    : { text, topic: null }
}

/** A fact (its text, before any " · from: " source) in a health, money or family topic. */
export function isSensitiveAgentMemoryFact(text: string): boolean {
  return AGENT_MEMORY_SENSITIVE_TOPICS.has(splitAgentMemoryTopic(text).topic ?? '')
}

/** A whole memory line in a health, money or family topic. */
export function isSensitiveAgentMemoryLine(line: string): boolean {
  const fact = parseBotMemoryFacts(line)[0]
  return fact ? isSensitiveAgentMemoryFact(fact.text) : false
}

/** The fact with `topic` as its tag (replacing any it had); null removes the tag. */
export function withAgentMemoryTopic(text: string, topic: string | null): string {
  const bare = splitAgentMemoryTopic(text).text
  return topic ? `${bare} · topic: ${topic}` : bare
}

/** `next` in `previous`'s topic when it names none itself: a rewritten fact stays where it was. */
export function keepAgentMemoryTopic(previous: string, next: string): string {
  const kept = splitAgentMemoryTopic(previous).topic
  return kept && splitAgentMemoryTopic(next).topic === null
    ? withAgentMemoryTopic(next, kept)
    : next
}

/** Where a You fact goes when nobody named a topic: rules and preferences have an obvious home. */
export function defaultYouTopic(kind: BotMemoryKind | null): string | null {
  return kind === 'rule' ? 'rules' : kind === 'preference' ? 'working-style' : null
}

/** A project fact's topic, from its kind word. */
export function projectTopicOf(text: string): string {
  const { kind } = botMemoryLineKind(text)
  switch (kind) {
    case 'rule':
    case 'preference':
      return 'conventions'
    case 'lesson':
      return 'lessons'
    case 'decision':
      return 'decisions'
    default:
      return 'facts'
  }
}

/** The You topics: the starter set, then the ones added since, with the person's own changes. */
export function mergeAgentMemoryTopics(
  saved: readonly Partial<AgentMemoryTopic>[]
): AgentMemoryTopic[] {
  const topics = AGENT_MEMORY_YOU_TOPICS.map((topic) => ({ ...topic }))
  for (const entry of saved) {
    const id = entry.id ? agentMemoryTopicId(entry.id) : ''
    if (!id || id === AGENT_MEMORY_UNSORTED_TOPIC) {
      continue
    }
    const known = topics.find((topic) => topic.id === id)
    const loads = entry.loads === 'always' || entry.loads === 'asked' ? entry.loads : undefined
    if (known) {
      known.name = entry.name?.trim() || known.name
      known.about = entry.about?.trim() || known.about
      known.loads = loads ?? known.loads
    } else {
      topics.push({
        id,
        name: entry.name?.trim() || id,
        about: entry.about?.trim() ?? '',
        loads: loads ?? 'always'
      })
    }
  }
  return topics
}

/** The topics a session never reads up front. */
export function askedTopicIds(topics: readonly AgentMemoryTopic[]): Set<string> {
  return new Set(topics.filter((topic) => topic.loads === 'asked').map((topic) => topic.id))
}

/**
 * MEMORY.md's lines minus the facts of "asked" topics, and which of those topics hold facts.
 * Forca fork: a rule always loads, whatever topic it sits in.
 */
export function linesForSession(
  lines: readonly string[],
  asked: ReadonlySet<string>
): { lines: string[]; held: Map<string, number> } {
  const held = new Map<string, number>()
  const kept = lines.filter((line) => {
    const fact = parseBotMemoryFacts(line)[0]
    const topic = fact ? splitAgentMemoryTopic(fact.text).topic : null
    if (topic && asked.has(topic) && botMemoryLineKind(fact?.text ?? '').kind !== 'rule') {
      held.set(topic, (held.get(topic) ?? 0) + 1)
      return false
    }
    return true
  })
  return { lines: kept, held }
}

export type AgentMemoryTopicFact = {
  /** The fact as Settings shows it: no topic tag, no source. */
  text: string
  /** The words that name this line to memory.forget and memory.replace. */
  words: string
  date: string | null
  source: string | null
}

export type AgentMemoryTopicGroup = AgentMemoryTopic & {
  facts: AgentMemoryTopicFact[]
  /** The newest fact's date. */
  updated: string | null
}

/** A scope's facts grouped by topic, in the topics' order; empty topics stay, unsorted goes last. */
export function groupAgentMemoryByTopic(
  memory: string,
  topics: readonly AgentMemoryTopic[],
  topicOf: (text: string, tagged: string | null) => string | null
): AgentMemoryTopicGroup[] {
  const groups = new Map<string, AgentMemoryTopicGroup>(
    topics.map((topic) => [topic.id, { ...topic, facts: [], updated: null }])
  )
  for (const fact of parseBotMemoryFacts(memory)) {
    const { text, topic: tagged } = splitAgentMemoryTopic(fact.text)
    const id = topicOf(text, tagged) ?? AGENT_MEMORY_UNSORTED_TOPIC
    let group = groups.get(id)
    if (!group) {
      group =
        id === AGENT_MEMORY_UNSORTED_TOPIC
          ? {
              id,
              name: 'Unsorted',
              about: 'Facts the nightly review has not sorted yet',
              loads: 'always',
              facts: [],
              updated: null
            }
          : { id, name: id, about: '', loads: 'always', facts: [], updated: null }
      groups.set(id, group)
    }
    group.facts.push({ text, words: text, date: fact.date, source: fact.source })
    if (fact.date && (!group.updated || fact.date > group.updated)) {
      group.updated = fact.date
    }
  }
  const unsorted = groups.get(AGENT_MEMORY_UNSORTED_TOPIC)
  groups.delete(AGENT_MEMORY_UNSORTED_TOPIC)
  return [...groups.values(), ...(unsorted ? [unsorted] : [])]
}

/** You facts by their tag, or by their kind when untagged. */
export function youTopicOf(text: string, tagged: string | null): string | null {
  return tagged ?? defaultYouTopic(botMemoryLineKind(text).kind)
}
