// Forca fork: the shared memory's connected layers. Orca's Markdown stays the one source of truth;
// a layer is a helper. Recall asks it during `orca memory search` (two seconds at most, answers
// quoted as data). Mirror sends it every fact, and removes the ones forgotten. Learn puts what it
// holds that Orca doesn't into the inbox, through the usual checks.
import { randomUUID } from 'node:crypto'
import { readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { botMemoryFactKeys } from '../../../shared/bot-memory-lines'
import { isSensitiveAgentMemoryLine } from '../../../shared/agent-memory/agent-memory-topics'
import {
  memoryLayerPreset,
  type MemoryLayerPreset,
  type MemoryLayerToolCall
} from '../../../shared/fleet/memory-layers/memory-layer-presets'
import {
  memoryLayerAddedIds,
  memoryLayerError,
  memoryLayerItems,
  type MemoryLayerToolResult
} from '../../../shared/fleet/memory-layers/memory-layer-results'
import {
  MEMORY_LAYERS_FILE,
  type MemoryLayerConnection,
  memoryLayerMirrorPlan,
  memoryLayersText,
  type MemoryLayerView,
  parseMemoryLayers
} from '../../../shared/fleet/memory-layers/memory-layer-state'
import { agentMemory } from '../../agent-memory/agent-memory-runtime'
import { agentMemoryFile } from '../../agent-memory/agent-memory-history'
import { agentMemoryRoot, scopeOfKey, youScope } from '../../agent-memory/agent-memory-scopes'
import { dropMemoryLayerClient, memoryLayerClient } from './memory-layer-pool'

export const RECALL_WAIT_MS = 2_000
const CALL_TIMEOUT_MS = 30_000
const MIRROR_ADDS_PER_RUN = 50
const LEARNED_CAP = 2_000

export type MemoryLayerRecall = { layer: string; hits: string[]; error: string | null }

const presetOf = (layer: MemoryLayerConnection): MemoryLayerPreset =>
  memoryLayerPreset(layer.preset, layer.custom)

const filePath = (): string => join(agentMemoryRoot(), MEMORY_LAYERS_FILE)

export async function readMemoryLayers(): Promise<MemoryLayerConnection[]> {
  return parseMemoryLayers(await readFile(filePath(), 'utf8').catch(() => null))
}

let writing: Promise<unknown> = Promise.resolve()

/** Changes `layers.json` one writer at a time, written whole and renamed into place. */
export function changeMemoryLayers<T>(
  change: (layers: MemoryLayerConnection[]) => { layers: MemoryLayerConnection[]; result: T }
): Promise<T> {
  const run = writing.then(async () => {
    const { layers, result } = change(await readMemoryLayers())
    const temp = `${filePath()}.${process.pid}.tmp`
    await writeFile(temp, memoryLayersText(layers), 'utf8')
    await rename(temp, filePath())
    return result
  })
  writing = run.catch(() => {})
  return run
}

const patchLayer = (id: string, patch: Partial<MemoryLayerConnection>) =>
  changeMemoryLayers((layers) => ({
    layers: layers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)),
    result: undefined
  }))

export function memoryLayerView(layer: MemoryLayerConnection): MemoryLayerView {
  const { mirrored, learned: _learned, ...rest } = layer
  const preset = presetOf(layer)
  return {
    ...rest,
    presetName: preset.name,
    mirroredCount: Object.keys(mirrored).length,
    canMirror: preset.add !== null,
    canLearn: preset.list !== null
  }
}

export function newMemoryLayer(
  input: Pick<MemoryLayerConnection, 'serverId' | 'serverName' | 'preset' | 'tag' | 'custom'>
): MemoryLayerConnection {
  // Only Recall at first: nothing leaves this machine until the person turns Mirror on.
  return {
    id: randomUUID(),
    ...input,
    recall: true,
    mirror: false,
    learn: false,
    scopes: 'you',
    mirrored: {},
    learned: [],
    lastMirrorAt: null,
    lastLearnAt: null,
    lastError: null
  }
}

async function call(
  layer: MemoryLayerConnection,
  request: MemoryLayerToolCall,
  timeoutMs = CALL_TIMEOUT_MS
): Promise<MemoryLayerToolResult> {
  try {
    const client = await memoryLayerClient(layer)
    return await client.call(request.tool, request.args, timeoutMs)
  } catch (error) {
    dropMemoryLayerClient(layer)
    throw error
  }
}

const message = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).slice(0, 200)

function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${ms / 1000} s`)), ms)
  })
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer))
}

/** Each Recall layer's answers to `query`. A slow layer is skipped, still opening for next time. */
export async function recallMemoryLayers(query: string): Promise<MemoryLayerRecall[]> {
  const layers = (await readMemoryLayers()).filter((layer) => layer.recall)
  return Promise.all(
    layers.map(async (layer): Promise<MemoryLayerRecall> => {
      const name = `${layer.serverName} (${presetOf(layer).name})`
      try {
        const result = await within(
          call(layer, presetOf(layer).recall(query, layer.tag)),
          RECALL_WAIT_MS
        )
        const failed = memoryLayerError(result)
        return {
          layer: name,
          hits: memoryLayerItems(result)
            .slice(0, 5)
            .map(({ text }) => text),
          error: failed
        }
      } catch (error) {
        return { layer: name, hits: [], error: message(error) }
      }
    })
  )
}

/** The facts Mirror sends: You's, and every project's when the layer takes all. */
async function memoryFacts(scopes: MemoryLayerConnection['scopes']): Promise<Set<string>> {
  const root = agentMemoryRoot()
  const files = [join(youScope(root).folder, 'MEMORY.md')]
  if (scopes === 'all') {
    const projects = await readdir(join(root, 'projects')).catch((): string[] => [])
    // A project's MEMORY.md may live in its repo; agentMemoryFile finds it either way.
    files.push(
      ...projects.flatMap((slug) => {
        const scope = scopeOfKey(root, `project:${slug}`)
        return scope ? [agentMemoryFile(scope)] : []
      })
    )
  }
  const facts = new Set<string>()
  for (const file of files) {
    const text = await readFile(file, 'utf8').catch(() => '')
    // Health, money and family facts never leave this machine, even ones saved before the store.
    const shareable = text
      .split('\n')
      .filter((line) => !isSensitiveAgentMemoryLine(line))
      .join('\n')
    for (const fact of botMemoryFactKeys(shareable)) {
      facts.add(fact)
    }
  }
  return facts
}

async function mirrorOne(
  layer: MemoryLayerConnection
): Promise<{ added: number; removed: number }> {
  const preset = presetOf(layer)
  const { add, remove } = memoryLayerMirrorPlan(
    await memoryFacts(layer.scopes),
    layer.mirrored,
    MIRROR_ADDS_PER_RUN
  )
  const mirrored: Record<string, string[]> = { ...layer.mirrored }
  for (const { fact, ids } of remove) {
    for (const request of preset.remove?.(ids, fact, layer.tag) ?? []) {
      await call(layer, request)
    }
    delete mirrored[fact]
  }
  for (const fact of add) {
    if (!preset.add) {
      break
    }
    const ownId = randomUUID()
    const result = await call(layer, preset.add(fact, ownId, layer.tag))
    const failed = memoryLayerError(result)
    if (failed) {
      throw new Error(failed)
    }
    mirrored[fact] = preset.keepsOwnId ? [ownId] : memoryLayerAddedIds(result)
  }
  await patchLayer(layer.id, { mirrored, lastMirrorAt: new Date().toISOString(), lastError: null })
  return { added: add.length, removed: remove.length }
}

/** Brings every Mirror layer in line with the memory; one failing layer doesn't stop the rest. */
export async function mirrorMemoryLayers(): Promise<{
  added: number
  removed: number
  failed: string[]
}> {
  const failed: string[] = []
  const totals = { added: 0, removed: 0, failed }
  for (const layer of (await readMemoryLayers()).filter((entry) => entry.mirror)) {
    try {
      const done = await mirrorOne(layer)
      totals.added += done.added
      totals.removed += done.removed
    } catch (error) {
      totals.failed.push(`${layer.serverName}: ${message(error)}`)
      await patchLayer(layer.id, { lastError: message(error) })
    }
  }
  return totals
}

/** Puts what each Learn layer holds, and Orca doesn't, into the inbox. */
export async function learnFromMemoryLayers(
  only?: string
): Promise<{ queued: number; skipped: number; failed: string[] }> {
  const failed: string[] = []
  const totals = { queued: 0, skipped: 0, failed }
  const known = await memoryFacts('all')
  for (const layer of (await readMemoryLayers()).filter((entry) =>
    only ? entry.id === only : entry.learn
  )) {
    const list = presetOf(layer).list?.(layer.tag)
    if (!list) {
      continue
    }
    try {
      const mirroredIds = new Set(Object.values(layer.mirrored).flat())
      const learned = new Set(layer.learned)
      const fresh = memoryLayerItems(await call(layer, list)).filter(({ id, text }) => {
        const mark = id ?? text
        return (
          !learned.has(mark) &&
          !(id && mirroredIds.has(id)) &&
          !known.has(text) &&
          !(text in layer.mirrored)
        )
      })
      const scope = youScope(agentMemoryRoot())
      const done = await agentMemory().importToInbox(
        fresh.map(({ text }) => ({ scope, fact: text })),
        `${presetOf(layer).name} (connected layer)`
      )
      totals.queued += done.queued
      totals.skipped += done.skipped
      const marks = [...layer.learned, ...fresh.map(({ id, text }) => id ?? text)]
      await patchLayer(layer.id, {
        learned: marks.slice(-LEARNED_CAP),
        lastLearnAt: new Date().toISOString(),
        lastError: null
      })
    } catch (error) {
      totals.failed.push(`${layer.serverName}: ${message(error)}`)
      await patchLayer(layer.id, { lastError: message(error) })
    }
  }
  return totals
}

/** Which of the preset's tools the server lacks; throws when it doesn't start. */
export async function checkMemoryLayer(
  layer: MemoryLayerConnection,
  wanted: readonly string[]
): Promise<string[]> {
  try {
    const tools = new Set(await (await memoryLayerClient(layer)).tools())
    return wanted.filter((tool) => !tools.has(tool))
  } catch (error) {
    dropMemoryLayerClient(layer)
    throw error
  }
}
