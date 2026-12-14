// Forca fork: how Orca talks to each outside memory layer's MCP tools. Every layer offers add,
// search, list and delete under its own names; a preset maps Orca's four asks onto them. Tool and
// argument names were checked against each server's source on 2026-12-14.

export type MemoryLayerPresetId =
  | 'mem0'
  | 'supermemory'
  | 'graphiti'
  | 'gbrain'
  | 'cognee'
  | 'basic-memory'
  | 'custom'

export const MEMORY_LAYER_PRESET_IDS: readonly MemoryLayerPresetId[] = [
  'mem0',
  'supermemory',
  'graphiti',
  'gbrain',
  'cognee',
  'basic-memory',
  'custom'
]

export type MemoryLayerToolCall = { tool: string; args: Record<string, unknown> }

/** The custom preset's two names: the search tool, and the argument that takes the words. */
export type MemoryLayerCustomTools = { searchTool: string; queryArg: string }

export type MemoryLayerPreset = {
  id: MemoryLayerPresetId
  name: string
  /** What the scope tag means for this layer, shown next to its box in Settings. */
  tagHint: string
  recall: (query: string, tag: string | null) => MemoryLayerToolCall
  /** Saves one fact. `ownId` is an id Orca made, for layers that take one from the caller. */
  add: ((text: string, ownId: string, tag: string | null) => MemoryLayerToolCall) | null
  /** True when the layer keeps the id Orca gave it, so delete can name it. */
  keepsOwnId: boolean
  remove:
    | ((ids: readonly string[], text: string, tag: string | null) => MemoryLayerToolCall[])
    | null
  list: ((tag: string | null) => MemoryLayerToolCall) | null
}

const withTag = (key: string, tag: string | null): Record<string, string> =>
  tag ? { [key]: tag } : {}

const mem0Filters = (tag: string | null) => ({ AND: [{ user_id: tag ?? 'orca' }] })

const MEM0: MemoryLayerPreset = {
  id: 'mem0',
  name: 'Mem0',
  tagHint: 'user_id (default: orca)',
  recall: (query, tag) => ({
    tool: 'search_memories',
    args: { query, filters: mem0Filters(tag), limit: 5 }
  }),
  add: (text, _ownId, tag) => ({
    tool: 'add_memory',
    args: { text, user_id: tag ?? 'orca', metadata: { source: 'orca' } }
  }),
  keepsOwnId: false,
  remove: (ids) => ids.map((id) => ({ tool: 'delete_memory', args: { memory_id: id } })),
  list: (tag) => ({
    tool: 'get_memories',
    args: { filters: mem0Filters(tag), page: 1, page_size: 100 }
  })
}

const SUPERMEMORY: MemoryLayerPreset = {
  id: 'supermemory',
  name: 'Supermemory',
  tagHint: 'namespace (a space key; empty for the default space)',
  recall: (query, tag) => ({
    tool: 'search_memory',
    args: { query, ...withTag('namespace', tag) }
  }),
  add: (text, _ownId, tag) => ({
    tool: 'add_memory',
    args: { content: text, ...withTag('namespace', tag) }
  }),
  keepsOwnId: false,
  // Its ids name documents, not the memories pulled from them; the exact text finds those.
  remove: (_ids, text, tag) => [
    { tool: 'forget_memory', args: { content: text, ...withTag('namespace', tag) } }
  ],
  list: (tag) => ({
    tool: 'list_memories',
    args: { page: 1, limit: 50, ...withTag('namespace', tag) }
  })
}

const GRAPHITI: MemoryLayerPreset = {
  id: 'graphiti',
  name: 'Graphiti',
  tagHint: 'group_id (default: orca)',
  recall: (query, tag) => ({
    tool: 'search_memory_facts',
    args: { query, group_ids: [tag ?? 'orca'], max_facts: 5 }
  }),
  add: (text, ownId, tag) => ({
    tool: 'add_memory',
    args: {
      name: 'Orca memory',
      episode_body: text,
      group_id: tag ?? 'orca',
      source: 'text',
      source_description: 'Orca shared memory',
      uuid: ownId
    }
  }),
  keepsOwnId: true,
  remove: (ids, _text, tag) =>
    ids.map((uuid) => ({ tool: 'delete_episode', args: { uuid, group_id: tag ?? 'orca' } })),
  list: (tag) => ({ tool: 'get_episodes', args: { group_ids: [tag ?? 'orca'], max_episodes: 100 } })
}

const gbrainSlug = (id: string, tag: string | null): string => `${tag ?? 'orca-memory'}/${id}`

// One page per fact, in a folder of its own, so the person's other pages are never touched. Recall
// uses keyword `search`: the hybrid `query` may call an embedding model and miss the wait.
const GBRAIN: MemoryLayerPreset = {
  id: 'gbrain',
  name: 'GBrain',
  tagHint: 'page folder (default: orca-memory)',
  recall: (query) => ({ tool: 'search', args: { query, limit: 5 } }),
  add: (text, ownId, tag) => ({
    tool: 'put_page',
    args: {
      slug: gbrainSlug(ownId, tag),
      content: `---\ntitle: ${JSON.stringify(text.slice(0, 80))}\ntype: note\ntags: [orca-memory]\n---\n\n${text}\n`,
      // Newer GBrain asks where text came from; older versions ignore it.
      content_origin: 'inferred'
    }
  }),
  keepsOwnId: true,
  remove: (ids, _text, tag) =>
    // Newer GBrain wants the page's revision unless forced; these pages are Orca's own.
    ids.map((id) => ({ tool: 'delete_page', args: { slug: gbrainSlug(id, tag), force: true } })),
  // Its list gives titles, not facts, and the brain holds far more than memory.
  list: null
}

// Recall only. Its `remember` answers with no id, so a forgotten fact could never be deleted there,
// and it needs its own model key. CHUNKS returns the stored text, not a model's written answer.
const COGNEE: MemoryLayerPreset = {
  id: 'cognee',
  name: 'Cognee',
  tagHint: 'datasets, comma-separated (empty: all)',
  recall: (query, tag) => ({
    tool: 'recall',
    args: { query, search_type: 'CHUNKS', top_k: 5, ...withTag('datasets', tag) }
  }),
  add: null,
  keepsOwnId: false,
  remove: null,
  list: null
}

const BASIC_MEMORY: MemoryLayerPreset = {
  id: 'basic-memory',
  name: 'Basic Memory',
  tagHint: 'project (empty for its default project)',
  recall: (query, tag) => ({
    tool: 'bm_search',
    args: { query, output_format: 'json', ...withTag('project', tag) }
  }),
  add: (text, ownId, tag) => ({
    tool: 'bm_write',
    args: { title: `orca-${ownId}`, directory: 'orca', content: text, ...withTag('project', tag) }
  }),
  keepsOwnId: true,
  remove: (ids, _text, tag) =>
    ids.map((id) => ({
      tool: 'bm_delete',
      args: { identifier: `orca-${id}`, ...withTag('project', tag) }
    })),
  // Its notes are Markdown files; open the folder rather than learning from it.
  list: null
}

export function memoryLayerPreset(
  id: MemoryLayerPresetId,
  custom?: MemoryLayerCustomTools
): MemoryLayerPreset {
  switch (id) {
    case 'mem0':
      return MEM0
    case 'supermemory':
      return SUPERMEMORY
    case 'graphiti':
      return GRAPHITI
    case 'gbrain':
      return GBRAIN
    case 'cognee':
      return COGNEE
    case 'basic-memory':
      return BASIC_MEMORY
    case 'custom':
      return {
        id,
        name: 'Custom',
        tagHint: 'not used',
        recall: (query) => ({
          tool: custom?.searchTool ?? 'search',
          args: { [custom?.queryArg ?? 'query']: query }
        }),
        add: null,
        keepsOwnId: false,
        remove: null,
        list: null
      }
  }
}

/** The tools a preset calls, so a check can say which the server lacks. */
export function memoryLayerPresetTools(preset: MemoryLayerPreset): string[] {
  const calls = [
    preset.recall('x', null),
    preset.add?.('x', 'x', null),
    ...(preset.remove?.(['x'], 'x', null) ?? []),
    preset.list?.(null)
  ]
  return [...new Set(calls.flatMap((call) => (call ? [call.tool] : [])))]
}
