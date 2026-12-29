// Forca fork: `memory.layers`, the outside memory layers this machine connects. Anyone may list
// them; only the person connects, changes, removes, sets GBrain up, or sends facts out (Mirror)
// and pulls them in (Learn), because those choose what leaves this machine and what it installs.
import { MemoryLayers } from '../../../../../shared/rpc-contract/agent-memory-params'
import {
  memoryLayerPreset,
  memoryLayerPresetTools
} from '../../../../../shared/fleet/memory-layers/memory-layer-presets'
import type { MemoryLayerConnection } from '../../../../../shared/fleet/memory-layers/memory-layer-state'
import { agentMemoryEnabled } from '../../../../agent-memory/agent-memory-runtime'
import { mcpServerEntriesForLaunch } from '../../../../mcp-servers/mcp-host-list-launch'
import { dropMemoryLayerClient } from '../../../../fleet/memory-layers/memory-layer-pool'
import {
  changeMemoryLayers,
  checkMemoryLayer,
  learnFromMemoryLayers,
  memoryLayerView,
  mirrorMemoryLayers,
  newMemoryLayer,
  readMemoryLayers
} from '../../../../fleet/memory-layers/memory-layers'
import { kickMemoryLayerMirror } from '../../../../fleet/memory-layers/memory-layers-runtime'
import { setUpGbrain } from '../../../../fleet/memory-layers/gbrain-setup'
import { defineMethod, InvalidArgumentError } from '../../core'
import { requirePerson } from '../agent-memory-person'

/** This machine's MCP servers a layer can use: each with an id, by name. */
async function hostServers(): Promise<
  { id: string; name: string; transport: 'http' | 'command' }[]
> {
  const { entries } = await mcpServerEntriesForLaunch('orca', 'any')
  return entries.flatMap(({ id, server }) =>
    id ? [{ id, name: server.name, transport: 'url' in server ? 'http' : 'command' }] : []
  )
}

async function layerOf(id: string | undefined): Promise<MemoryLayerConnection> {
  const layer = (await readMemoryLayers()).find((entry) => entry.id === id)
  if (!layer) {
    throw new InvalidArgumentError('No connected layer has that id. See `orca memory layers`.')
  }
  return layer
}

export const FLEET_MEMORY_LAYER_METHODS = [
  defineMethod({
    name: 'memory.layers',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryLayers,
    handler: async (params, context) => {
      if (!agentMemoryEnabled(context.runtime.parts.host.requireStore())) {
        throw new InvalidArgumentError(
          'Shared memory is off. Turn it on in Settings → Experimental.'
        )
      }
      const action = params.action ?? 'list'
      const listed = async () => ({
        layers: (await readMemoryLayers()).map(memoryLayerView),
        servers: await hostServers()
      })
      if (action === 'list') {
        return listed()
      }
      requirePerson(context, 'connect memory layers and choose what they get')
      if (action === 'connect') {
        const server = (await hostServers()).find((entry) => entry.id === params.serverId)
        if (!server || !params.preset) {
          throw new InvalidArgumentError(
            'Pick one of your MCP servers and the kind of layer it is.'
          )
        }
        const custom =
          params.preset === 'custom'
            ? { searchTool: params.searchTool ?? 'search', queryArg: params.queryArg ?? 'query' }
            : undefined
        const layer = newMemoryLayer({
          serverId: server.id,
          serverName: server.name,
          preset: params.preset,
          tag: params.tag ?? null,
          custom
        })
        await changeMemoryLayers((layers) => ({ layers: [...layers, layer], result: undefined }))
        return listed()
      }
      if (action === 'mirror') {
        return mirrorMemoryLayers()
      }
      if (action === 'setup-gbrain') {
        return { ...(await setUpGbrain()), ...(await listed()) }
      }
      const layer = await layerOf(params.id)
      if (action === 'remove') {
        dropMemoryLayerClient(layer)
        await changeMemoryLayers((layers) => ({
          layers: layers.filter((entry) => entry.id !== layer.id),
          result: undefined
        }))
        return listed()
      }
      if (action === 'update') {
        const preset = memoryLayerPreset(layer.preset, layer.custom)
        const patch = {
          ...(params.recall === undefined ? {} : { recall: params.recall }),
          ...(params.mirror === undefined || !preset.add ? {} : { mirror: params.mirror }),
          ...(params.learn === undefined || !preset.list ? {} : { learn: params.learn }),
          ...(params.scopes ? { scopes: params.scopes } : {}),
          ...(params.tag === undefined ? {} : { tag: params.tag })
        }
        await changeMemoryLayers((layers) => ({
          layers: layers.map((entry) => (entry.id === layer.id ? { ...entry, ...patch } : entry)),
          result: undefined
        }))
        if (patch.mirror || patch.scopes) {
          kickMemoryLayerMirror(1_000)
        }
        return listed()
      }
      if (action === 'check') {
        const preset = memoryLayerPreset(layer.preset, layer.custom)
        try {
          const missing = await checkMemoryLayer(layer, memoryLayerPresetTools(preset))
          return { ok: missing.length === 0, missing, error: null }
        } catch (error) {
          return {
            ok: false,
            missing: [],
            error: error instanceof Error ? error.message : String(error)
          }
        }
      }
      return learnFromMemoryLayers(layer.id)
    }
  })
]
