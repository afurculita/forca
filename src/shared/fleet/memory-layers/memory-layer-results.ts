// Forca fork: what an outside memory layer's tool answered, as items Orca can use. Layers answer in
// JSON (Mem0, Graphiti, Basic Memory), in JSON plus text (Supermemory) or in prose (Cognee), so
// this reads whichever it gets: structured content first, then each text block.

export type MemoryLayerItem = { id: string | null; text: string }

/** The parts of an MCP `tools/call` result this reads. */
export type MemoryLayerToolResult = {
  content?: readonly unknown[]
  structuredContent?: unknown
  isError?: boolean
}

const ITEM_CAP = 20
const TEXT_CAP = 500
const ID_KEYS = ['id', 'uuid', 'memory_id', 'permalink', 'slug']
const TEXT_KEYS = [
  'memory',
  'fact',
  'chunk_text',
  'text',
  'content',
  'episode_body',
  'summary',
  'title',
  'name'
]
const LIST_KEYS = ['results', 'memories', 'facts', 'episodes', 'items', 'data', 'nodes']
// Supermemory's text form: `- <id> [87%] <text> (document: <docId>)`.
// Cognee's: a count first (`3 memories found (…)`), then `[source] <text>`, maybe `refs: …` lines.
const COUNT_LINE = /^\d+ memor(?:y|ies) found\b/i
const REFS_LINE = /^refs:/i
const SOURCE_TAG = /^\[[^\]]+\]\s+/
const SCORED_LINE = /^-\s+(\S+)\s+\[\d+%\]\s+(.+?)(?:\s+\(document:[^)]*\))?$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const firstString = (record: Record<string, unknown>, keys: readonly string[]): string | null => {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim() !== '') {
      return value
    }
    if (typeof value === 'number') {
      return String(value)
    }
  }
  return null
}

function itemsOfJson(value: unknown, depth = 0): MemoryLayerItem[] {
  if (depth > 4) {
    return []
  }
  if (Array.isArray(value)) {
    return value.flatMap((entry) => {
      if (typeof entry === 'string') {
        return [{ id: null, text: entry }]
      }
      if (!isRecord(entry)) {
        return []
      }
      const text = firstString(entry, TEXT_KEYS)
      return text ? [{ id: firstString(entry, ID_KEYS), text }] : itemsOfJson(entry, depth + 1)
    })
  }
  if (!isRecord(value)) {
    return []
  }
  for (const key of LIST_KEYS) {
    if (Array.isArray(value[key]) || isRecord(value[key])) {
      const found = itemsOfJson(value[key], depth + 1)
      if (found.length > 0) {
        return found
      }
    }
  }
  return []
}

function isJsonText(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return false
  }
  try {
    JSON.parse(trimmed)
    return true
  } catch {
    return false
  }
}

// GBrain wraps text an MCP client wrote: `[quoted … excerpt from <slug>; …]` and a ```text fence.
const QUOTED = /^\[quoted [^\]]*\]\s*```[a-z]*\n([\s\S]*?)\n?```\s*$/

const unquoted = (text: string): string => QUOTED.exec(text.trim())?.[1] ?? text

function itemsOfText(text: string): MemoryLayerItem[] {
  const trimmed = text.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      // JSON that names nothing (`[]`, `{"results": []}`) is no hits, not a line of text.
      return itemsOfJson(JSON.parse(trimmed))
    } catch {
      // Prose that starts with a bracket: read it as lines below.
    }
  }
  return trimmed.split(/\r?\n/).flatMap((raw): MemoryLayerItem[] => {
    const line = raw.trim()
    const scored = SCORED_LINE.exec(line)
    if (scored) {
      return [{ id: scored[1], text: scored[2] }]
    }
    if (COUNT_LINE.test(line) || REFS_LINE.test(line)) {
      return []
    }
    const body = line.replace(/^[-*\u2022]\s+/, '').replace(SOURCE_TAG, '')
    return body === '' ? [] : [{ id: null, text: body }]
  })
}

const textBlocks = (content: readonly unknown[] | undefined): string[] =>
  (content ?? []).flatMap((block) =>
    isRecord(block) && block.type === 'text' && typeof block.text === 'string' ? [block.text] : []
  )

/** The items a result names, each once, capped; empty for an error. */
export function memoryLayerItems(result: MemoryLayerToolResult): MemoryLayerItem[] {
  if (result.isError) {
    return []
  }
  const structured = itemsOfJson(result.structuredContent)
  const blocks = textBlocks(result.content)
  // GBrain sends its rows as JSON, then prose notices about them; the notices aren't hits.
  const json = blocks.filter(isJsonText)
  const items =
    structured.length > 0 ? structured : (json.length > 0 ? json : blocks).flatMap(itemsOfText)
  const seen = new Set<string>()
  return items
    .map(({ id, text }) => ({
      id,
      text: unquoted(text).replace(/\s+/g, ' ').trim().slice(0, TEXT_CAP)
    }))
    .filter(({ text }) => {
      if (text === '' || seen.has(text)) {
        return false
      }
      seen.add(text)
      return true
    })
    .slice(0, ITEM_CAP)
}

/** The error text of a failed call, for the status line. */
export function memoryLayerError(result: MemoryLayerToolResult): string | null {
  return result.isError ? textBlocks(result.content).join(' ').slice(0, 200) || 'failed' : null
}

/** The ids an add answered with: Supermemory's `Document accepted (ID: …)` or JSON items. */
export function memoryLayerAddedIds(result: MemoryLayerToolResult): string[] {
  const ids = memoryLayerItems(result).flatMap(({ id }) => (id ? [id] : []))
  const named = textBlocks(result.content).flatMap((text) =>
    [...text.matchAll(/\bID:\s*([\w-]+)/g)].map((match) => match[1])
  )
  return [...new Set([...ids, ...named])]
}
