// Forca fork: the shared memory and the private store behind one door. A fact in a health, money or
// family topic goes to the private store, or is refused while the person keeps none there. Forget,
// replace, search and undo look in the shared memory first, then in the private store.
import { isSensitiveAgentMemoryFact } from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryPrivate } from './agent-memory-private'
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

export function createAgentMemoryRouted(main: Service, store: AgentMemoryPrivate) {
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
      return held.size === 0
        ? shown
        : shown.map((one) => (one.scope === 'you' ? withHeld(one, held) : one))
    },

    search: async (scopes: readonly AgentMemoryScope[], query: string, limit = 20) => {
      const hits = await main.search(scopes, query, limit)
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
