// Forca fork: the outside memory layers this machine connects, kept in `layers.json` in the memory
// folder. It stays on this machine (the git sync ignores it): the MCP servers it names, and their
// keys, are this machine's. It holds no keys itself, only the server's id.
import * as z from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const MEMORY_LAYERS_FILE = 'layers.json'

const ConnectionSchema = lazyZodSchema(() =>
  z.object({
    id: z.string(),
    /** The MCP server's id in Settings → MCP Servers, and its name when connected. */
    serverId: z.string(),
    serverName: z.string(),
    preset: z.enum([
      'mem0',
      'supermemory',
      'graphiti',
      'gbrain',
      'cognee',
      'basic-memory',
      'custom'
    ]),
    tag: z.string().nullable(),
    custom: z.object({ searchTool: z.string(), queryArg: z.string() }).optional(),
    recall: z.boolean(),
    mirror: z.boolean(),
    learn: z.boolean(),
    /** Which facts Mirror sends: only You, or every project's too. */
    scopes: z.enum(['you', 'all']),
    /** Each mirrored fact, by its words, and the layer's ids for it. */
    mirrored: z.record(z.string(), z.array(z.string())),
    /** Layer items Learn already put in the inbox (ids, or the text when there is none). */
    learned: z.array(z.string()),
    lastMirrorAt: z.string().nullable(),
    lastLearnAt: z.string().nullable(),
    lastError: z.string().nullable()
  })
)

export type MemoryLayerConnection = z.infer<typeof ConnectionSchema>

const FileSchema = lazyZodSchema(() => z.object({ layers: z.array(ConnectionSchema) }))

export function parseMemoryLayers(text: string | null): MemoryLayerConnection[] {
  if (!text) {
    return []
  }
  try {
    const parsed = FileSchema.safeParse(JSON.parse(text))
    return parsed.success ? parsed.data.layers : []
  } catch {
    return []
  }
}

export function memoryLayersText(layers: readonly MemoryLayerConnection[]): string {
  return `${JSON.stringify({ layers }, null, 2)}\n`
}

/** One connection as Settings and `orca memory layers` show it: no maps. */
export type MemoryLayerView = Omit<MemoryLayerConnection, 'mirrored' | 'learned'> & {
  presetName: string
  mirroredCount: number
  canMirror: boolean
  canLearn: boolean
}

/** What Mirror must do so the layer holds exactly `facts`, at most `cap` adds a run. */
export function memoryLayerMirrorPlan(
  facts: ReadonlySet<string>,
  mirrored: Readonly<Record<string, readonly string[]>>,
  cap: number
): { add: string[]; remove: { fact: string; ids: readonly string[] }[] } {
  const add = [...facts].filter((fact) => !(fact in mirrored)).slice(0, cap)
  const remove = Object.entries(mirrored)
    .filter(([fact]) => !facts.has(fact))
    .map(([fact, ids]) => ({ fact, ids }))
  return { add, remove }
}
