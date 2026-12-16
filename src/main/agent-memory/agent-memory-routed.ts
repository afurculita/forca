// Forca fork: the shared memory and the private store behind one door. A fact in a health, money or
// family topic goes to the private store, or is refused while the person keeps none there. Forget,
// replace, search and undo look in the shared memory first, then in the private store.
import { closestTopic } from '../../shared/agent-memory/agent-memory-topic-sort'
import {
  AGENT_MEMORY_PROJECT_TOPICS,
  AGENT_MEMORY_SENSITIVE_TOPICS,
  AGENT_MEMORY_UNSORTED_TOPIC,
  type AgentMemoryTopic,
  isSensitiveAgentMemoryFact
} from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryPrivate } from './agent-memory-private'
import type { AgentMemoryProjectKnowledge } from './agent-memory-project-knowledge'
import type { AgentMemoryScope } from './agent-memory-scopes'
import type {
  AgentMemoryAddResult,
  AgentMemoryService,
  AgentMemoryShown
} from './agent-memory-service'

type Service = AgentMemoryService

const hasYou = (scopes: readonly AgentMemoryScope[]): boolean =>
  scopes.some((scope) => scope.kind === 'you')

function withHeld(shown: AgentMemoryShown, more: ReadonlyMap<string, number>): AgentMemoryShown {
  const counts = new Map((shown.held ?? []).map(({ topic, count }) => [topic, count]))
  for (const [topic, count] of more) {
    counts.set(topic, (counts.get(topic) ?? 0) + count)
  }
  return { ...shown, held: [...counts].map(([topic, count]) => ({ topic, count })) }
}

/** Each held topic with its name, what it holds and when to load it, for the session's directory. */
function described(shown: AgentMemoryShown, topics: readonly AgentMemoryTopic[]): AgentMemoryShown {
  if (!shown.held) {
    return shown
  }
  const byId = new Map(topics.map((topic) => [topic.id, topic]))
  const held = shown.held.map((entry) => {
    const topic = byId.get(entry.topic)
    return topic
      ? { ...entry, name: topic.name, about: topic.about, when: topic.when ?? topic.about }
      : entry
  })
  return { ...shown, held }
}

/** The topic a scope files `name` under, near misses included; null when it has none like it. */
function topicIn(scope: AgentMemoryScope, name: string, you: readonly AgentMemoryTopic[]) {
  if (scope.kind !== 'you') {
    return closestTopic(name, AGENT_MEMORY_PROJECT_TOPICS)
  }
  return name === AGENT_MEMORY_UNSORTED_TOPIC ? name : closestTopic(name, you)
}

export function createAgentMemoryRouted(
  main: Service,
  store: AgentMemoryPrivate,
  /** Forca fork: the You topics, to describe the ones a session does not load. */
  topics: () => Promise<readonly AgentMemoryTopic[]> = async () => [],
  /** Forca fork: each project's knowledge base in its repo, read only. */
  knowledge: Pick<AgentMemoryProjectKnowledge, 'index' | 'search'> | null = null
) {
  const withKnowledge = async (
    shown: AgentMemoryShown,
    scope: AgentMemoryScope | undefined
  ): Promise<AgentMemoryShown> => {
    const index = knowledge && scope?.kind === 'project' ? await knowledge.index(scope) : null
    return index && index.files.length > 0 ? { ...shown, knowledge: index } : shown
  }

  const inPrivate = (scopes: readonly AgentMemoryScope[]): AgentMemoryScope[] =>
    hasYou(scopes) ? [store.scope()] : []

  return {
    add: async (input: Parameters<Service['add']>[0]): Promise<AgentMemoryAddResult> => {
      // The topic decides the store, so the fact is filed before it is routed.
      const text = await main.tag(input.scope, input.text, input.kind, input.topic)
      if (!isSensitiveAgentMemoryFact(text)) {
        return main.add({ ...input, text, topic: null })
      }
      if (!(await store.keeps())) {
        return { status: 'refused', reason: 'private-off', line: text }
      }
      return store.service.add({ ...input, text, topic: null, scope: store.scope() })
    },

    forget: async (input: Parameters<Service['forget']>[0]) => {
      const found = await main.forget(input)
      const scopes = inPrivate(input.scopes)
      return found.status === 'none' && scopes.length > 0
        ? store.service.forget({ ...input, scopes })
        : found
    },

    replace: async (input: Parameters<Service['replace']>[0]) => {
      const found = await main.replace(input)
      const scopes = inPrivate(input.scopes)
      return found.status === 'none' && scopes.length > 0
        ? store.service.replace({ ...input, scopes })
        : found
    },

    /** The private facts load in no session; their topics are counted, so agents know to search. */
    show: async (scopes: readonly AgentMemoryScope[]): Promise<AgentMemoryShown[]> => {
      const shown = await main.show(scopes)
      const held = await store.held()
      const known = await topics()
      return Promise.all(
        shown.map((one) =>
          withKnowledge(
            described(one.scope === 'you' && held.size > 0 ? withHeld(one, held) : one, known),
            scopes.find((scope) => scope.key === one.scope)
          )
        )
      )
    },

    /**
     * Forca fork: one topic in full from each scope that has it, read only-by-search or not; a
     * health, money or family topic from the private store. A near miss names the topic it means.
     */
    showTopic: async (scopes: readonly AgentMemoryScope[], name: string) => {
      const known = await topics()
      const shown: AgentMemoryShown[] = []
      for (const scope of scopes) {
        const topic = topicIn(scope, name, known)
        if (!topic) {
          continue
        }
        const kept = scope.kind === 'you' && AGENT_MEMORY_SENSITIVE_TOPICS.has(topic)
        if (kept && !(await store.keeps())) {
          continue
        }
        shown.push(
          kept
            ? await store.service.showTopic(store.scope(), topic)
            : await main.showTopic(scope, topic)
        )
      }
      return shown
    },

    search: async (scopes: readonly AgentMemoryScope[], query: string, limit = 20) => {
      // Forca fork: up to five lines from the projects' knowledge bases, after the memory's own.
      const documents = knowledge
        ? (
            await Promise.all(
              scopes
                .filter((scope) => scope.kind === 'project')
                .map((scope) => knowledge.search(scope, query))
            )
          )
            .flat()
            .slice(0, 5)
        : []
      const hits = [
        ...(await main.search(scopes, query, limit)).slice(0, limit - documents.length),
        ...documents
      ]
      const scopesHere = inPrivate(scopes)
      if (scopesHere.length === 0) {
        return hits
      }
      const kept = await store.service.search(scopesHere, query, limit)
      const marked = kept.map((hit) => ({
        ...hit,
        file: `private (this machine only)/${hit.file}`
      }))
      return [...marked, ...hits].slice(0, limit)
    },

    undo: async (id: string) => {
      const done = await main.undo(id)
      return done.status === 'nothing' ? store.service.undo(id) : done
    }
  }
}

export type AgentMemoryRouted = ReturnType<typeof createAgentMemoryRouted>
