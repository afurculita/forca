// Forca fork: the You topics on disk (you/topics.json holds only what differs from the starter set:
// topics agents added and the person's own names and loading choices), and the topic a new fact gets.
import { join } from 'node:path'
import type { BotMemoryKind } from '../../shared/bot-memory-line-kinds'
import {
  AGENT_MEMORY_UNSORTED_TOPIC,
  type AgentMemoryTopic,
  type AgentMemoryTopicLoads,
  agentMemoryTopicId,
  mergeAgentMemoryTopics,
  splitAgentMemoryTopic,
  withAgentMemoryTopic
} from '../../shared/agent-memory/agent-memory-topics'
import { parseSavedTopics } from '../../shared/agent-memory/agent-memory-sync-topics'
import { closestTopic, guessYouTopic } from '../../shared/agent-memory/agent-memory-topic-sort'
import type { AgentMemoryFiles } from './agent-memory-files'
import type { AgentMemoryScope } from './agent-memory-scopes'

type SavedTopic = Partial<AgentMemoryTopic>

const topicsPath = (root: string): string => join(root, 'you', 'topics.json')
// The last copy that parsed, on this machine only (the sync skips it). A topics.json broken by a
// hand edit is read from here, so the person's names and loading choices are never lost.
const goodPath = (root: string): string => `${topicsPath(root)}.good`

const parseSaved = (text: string | null): SavedTopic[] | null => parseSavedTopics(text)

function titled(id: string): string {
  const words = id.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function createAgentMemoryTopicStore(deps: { files: AgentMemoryFiles; root: () => string }) {
  const { files } = deps

  /** The saved topics; from the last good copy when topics.json does not parse. */
  const saved = async (): Promise<SavedTopic[]> => {
    const text = await files.read(topicsPath(deps.root()))
    const parsed = parseSaved(text)
    const good = await files.read(goodPath(deps.root()))
    if (parsed === null) {
      return parseSaved(good) ?? []
    }
    if (text !== null && text !== good) {
      await keepGood(text)
    }
    return parsed
  }
  const keepGood = (text: string): Promise<void> =>
    files.update(goodPath(deps.root()), '', () => ({ text, result: undefined }))

  const list = async (): Promise<AgentMemoryTopic[]> => mergeAgentMemoryTopics(await saved())

  const patch = async (id: string, change: SavedTopic): Promise<void> => {
    const fallback = await saved()
    const written = await files.update(topicsPath(deps.root()), '[]\n', (text) => {
      const current = parseSaved(text) ?? fallback
      const at = current.findIndex((entry) => entry.id === id)
      const next = { ...(at === -1 ? { id } : current[at]), ...change, id }
      const all =
        at === -1 ? [...current, next] : current.map((entry, i) => (i === at ? next : entry))
      const out = `${JSON.stringify(all, null, 2)}\n`
      return { text: out, result: out }
    })
    await keepGood(written)
  }

  /** The topic's id, added to the list (read in every session) when it is new; null for none. */
  const ensure = async (name: string): Promise<string | null> => (await start(name)).id

  /** Like ensure, and says whether this call added the topic, with the name it was given. */
  const start = async (
    name: string
  ): Promise<{ id: string | null; started: { id: string; name: string } | null }> => {
    const id = await resolve(name)
    if (!id || (await list()).some((known) => known.id === id)) {
      return { id, started: null }
    }
    await patch(id, { name: titled(id), loads: 'always' })
    return { id, started: { id, name: titled(id) } }
  }

  /**
   * The id a named topic files under, without adding it: a known topic it names or nearly names
   * (a typo never starts a topic of its own), else a new id, added once its fact is saved.
   */
  const resolve = async (name: string): Promise<string | null> => {
    const id = agentMemoryTopicId(name)
    if (!id || id === AGENT_MEMORY_UNSORTED_TOPIC) {
      return null
    }
    return closestTopic(id, await list()) ?? id
  }

  return {
    list,
    ensure,
    resolve,

    /**
     * Forca fork: a saved You fact's topic joins the list if it is new. The topic it started comes
     * back, for History; null when the topic was known or the fact is not a You fact.
     */
    saved: async (
      scope: AgentMemoryScope,
      fact: string
    ): Promise<{ id: string; name: string } | null> => {
      const { topic } = splitAgentMemoryTopic(fact)
      return scope.kind === 'you' && topic ? (await start(topic)).started : null
    },

    /** The person renames a topic, rewrites what it holds, or changes when sessions read it. */
    set: async (
      id: string,
      change: { name?: string; about?: string; loads?: AgentMemoryTopicLoads }
    ): Promise<AgentMemoryTopic[]> => {
      await patch(agentMemoryTopicId(id), change)
      return list()
    },

    /**
     * The fact with the topic it joins. You facts take the named topic (a new one joins the list,
     * read in every session until the person says otherwise, once the fact is saved), else one
     * their kind or words imply. Project facts take theirs from their kind word, so carry no tag.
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
      const named = await resolve(topic ?? written ?? '')
      return withAgentMemoryTopic(text, named ?? guessYouTopic(text, kind))
    }
  }
}

export type AgentMemoryTopicStore = ReturnType<typeof createAgentMemoryTopicStore>
