// Forca fork: one open client per connected layer, kept for ten minutes after its last use, so a
// search doesn't start `uvx` or sign in again each time. A failed call drops it; the next opens anew.
import { type MemoryLayerClient, openMemoryLayerClient } from './memory-layer-client'

const IDLE_MS = 10 * 60_000

type Entry = { opening: Promise<MemoryLayerClient>; idle: NodeJS.Timeout | null }

const pool = new Map<string, Entry>()

const keyOf = (layer: { id: string; serverId: string }): string => `${layer.id}:${layer.serverId}`

function closeEntry(key: string): void {
  const entry = pool.get(key)
  if (!entry) {
    return
  }
  pool.delete(key)
  if (entry.idle) {
    clearTimeout(entry.idle)
  }
  entry.opening.then((client) => client.close()).catch(() => {})
}

/** The layer's client, opened when needed; each use restarts its idle clock. */
export function memoryLayerClient(layer: {
  id: string
  serverId: string
  serverName: string
}): Promise<MemoryLayerClient> {
  const key = keyOf(layer)
  let entry = pool.get(key)
  if (!entry) {
    const opening = openMemoryLayerClient(layer.serverId, layer.serverName)
    entry = { opening, idle: null }
    pool.set(key, entry)
    opening.catch(() => {
      if (pool.get(key)?.opening === opening) {
        pool.delete(key)
      }
    })
  }
  if (entry.idle) {
    clearTimeout(entry.idle)
  }
  entry.idle = setTimeout(() => closeEntry(key), IDLE_MS)
  entry.idle.unref()
  return entry.opening
}

/** Closes the layer's client: after a failed call, or when the person removes the layer. */
export function dropMemoryLayerClient(layer: { id: string; serverId: string }): void {
  closeEntry(keyOf(layer))
}
