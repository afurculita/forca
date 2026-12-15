// Forca fork: the You topics on disk (you/topics.json holds only what differs from the starter set:
// topics agents added and the person's own names and loading choices), and the topic a new fact gets.
import { join } from 'node:path'
import { type BotMemoryKind, botMemoryLineKind } from '../../shared/bot-memory-line-kinds'
import {
  AGENT_MEMORY_UNSORTED_TOPIC,
  type AgentMemoryTopic,
  type AgentMemoryTopicLoads,
  agentMemoryTopicId,
  defaultYouTopic,
  mergeAgentMemoryTopics,
  splitAgentMemoryTopic,
  withAgentMemoryTopic
} from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryFiles } from './agent-memory-files'
import type { AgentMemoryScope } from './agent-memory-scopes'

type SavedTopic = Partial<AgentMemoryTopic>

const topicsPath = (root: string): string => join(root, 'you', 'topics.json')

function parseSaved(text: string | null): SavedTopic[] {
  if (!text) {
    return []
  }
  try {
    const value: unknown = JSON.parse(text)
    return Array.isArray(value)
      ? value.filter((entry): entry is SavedTopic => typeof entry === 'object' && entry !== null)
      : []
  } catch {
    return []
  }
}

function titled(id: string): string {
  const words = id.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function createAgentMemoryTopicStore(deps: { files: AgentMemoryFiles; root: () => string }) {
  const { files } = deps

  const list = async (): Promise<AgentMemoryTopic[]> =>
    mergeAgentMemoryTopics(parseSaved(await files.read(topicsPath(deps.root()))))

  const patch = async (id: string, change: SavedTopic): Promise<void> => {
    await files.update(topicsPath(deps.root()), '[]\n', (text) => {
      const saved = parseSaved(text)
      const at = saved.findIndex((entry) => entry.id === id)
      const next = { ...(at === -1 ? { id } : saved[at]), ...change, id }
      const all = at === -1 ? [...saved, next] : saved.map((entry, i) => (i === at ? next : entry))
      return { text: `${JSON.stringify(all, null, 2)}\n`, result: undefined }
    })
  }

  /** The topic's id, added to the list (read in every session) when it is new; null for none. */
  const ensure = async (name: string): Promise<string | null> => {
    const id = agentMemoryTopicId(name)
    if (!id || id === AGENT_MEMORY_UNSORTED_TOPIC) {
      return null
    }
    if (!(await list()).some((known) => known.id === id)) {
      await patch(id, { name: titled(id), loads: 'always' })
    }
    return id
  }

  return {
    list,
    ensure,

    /** The person renames a topic, rewrites what it holds, or changes when sessions read it. */
    set: async (
      id: string,
      change: { name?: string; about?: string; loads?: AgentMemoryTopicLoads }
    ): Promise<AgentMemoryTopic[]> => {
      await patch(agentMemoryTopicId(id), change)
      return list()
    },

    /**
     * The fact with the topic it joins. You facts take the named topic (a new one is added to the
     * list, read in every session until the person says otherwise), else one their kind implies.
     * Project facts take theirs from their kind word, so they carry no tag.
     */
    tag: async (
      scope: AgentMemoryScope,
      fact: string,
      kind: BotMemoryKind | null,
      topic: string | null | undefined
    ): Promise<string> => {
      const { text, topic: written } = splitAgentMemoryTopic(fact)
      if (scope.kind !== 'you') {
        return text
      }
      const named = await ensure(topic ?? written ?? '')
      return withAgentMemoryTopic(
        text,
        named ?? defaultYouTopic(kind ?? botMemoryLineKind(text).kind)
      )
    }
  }
}

export type AgentMemoryTopicStore = ReturnType<typeof createAgentMemoryTopicStore>
