// Forca fork: Settings → Memory's calls for connected memory layers, from the person's own window.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { MemoryLayerPresetId } from '../../../../shared/fleet/memory-layers/memory-layer-presets'
import type { MemoryLayerView } from '../../../../shared/fleet/memory-layers/memory-layer-state'

const LOCAL = { kind: 'local' } as const

export type MemoryLayersList = {
  layers: MemoryLayerView[]
  servers: { id: string; name: string; transport: 'http' | 'command' }[]
}

type Change = {
  id?: string
  serverId?: string
  preset?: MemoryLayerPresetId
  tag?: string | null
  searchTool?: string
  queryArg?: string
  recall?: boolean
  mirror?: boolean
  learn?: boolean
  scopes?: 'you' | 'all'
}

const call = <T>(action: string, params: Change = {}, timeoutMs = 60_000) =>
  callRuntimeRpc<T>(LOCAL, 'memory.layers', { action, ...params }, { responseTimeoutMs: timeoutMs })

export const memoryLayersRpc = {
  list: () => call<MemoryLayersList>('list'),
  connect: (params: Change) => call<MemoryLayersList>('connect', params),
  update: (id: string, patch: Change) => call<MemoryLayersList>('update', { id, ...patch }),
  remove: (id: string) => call<MemoryLayersList>('remove', { id }),
  check: (id: string) =>
    call<{ ok: boolean; missing: string[]; error: string | null }>('check', { id }, 120_000),
  learn: (id: string) =>
    call<{ queued: number; skipped: number; failed: string[] }>('learn', { id }, 300_000),
  mirror: () => call<{ added: number; removed: number; failed: string[] }>('mirror', {}, 600_000),
  // Installing Bun and GBrain the first time takes minutes.
  setupGbrain: () =>
    call<MemoryLayersList & { done: string[]; serverName: string }>('setup-gbrain', {}, 20 * 60_000)
}
