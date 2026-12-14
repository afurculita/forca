import { defineFixture } from '../../component-fixtures/component-fixture'
import { MemoryLayersSection } from './MemoryLayersSection'

const base = {
  tag: null,
  recall: true,
  learn: false,
  scopes: 'you',
  lastLearnAt: null,
  lastError: null
}

const mem0 = {
  ...base,
  id: 'layer-mem0',
  serverId: 'mem0',
  serverName: 'Mem0',
  preset: 'mem0',
  presetName: 'Mem0',
  mirror: true,
  learn: true,
  mirroredCount: 42,
  lastMirrorAt: '2026-12-14T09:30:00.000Z',
  lastLearnAt: '2026-12-14T05:00:00.000Z',
  canMirror: true,
  canLearn: true
}

const gbrain = {
  ...base,
  id: 'layer-gbrain',
  serverId: 'gbrain',
  serverName: 'GBrain',
  preset: 'gbrain',
  presetName: 'GBrain',
  mirror: false,
  mirroredCount: 0,
  lastMirrorAt: null,
  lastError: 'GBrain is off or no longer in Settings → MCP Servers',
  canMirror: true,
  canLearn: false
}

const cognee = {
  ...base,
  id: 'layer-cognee',
  serverId: 'cognee',
  serverName: 'Team brain',
  preset: 'cognee',
  presetName: 'Cognee',
  mirror: false,
  mirroredCount: 0,
  lastMirrorAt: null,
  canMirror: false,
  canLearn: false
}

const servers = [
  { id: 'mem0', name: 'Mem0', transport: 'http' },
  { id: 'gbrain', name: 'GBrain', transport: 'command' },
  { id: 'supermemory', name: 'Supermemory', transport: 'http' }
]

function stubLayers(list: Record<string, unknown>): void {
  const runtime: unknown = window.api.runtime
  Reflect.set(window.api, 'runtime', {
    ...(typeof runtime === 'object' ? runtime : {}),
    call: async ({ method }: { method: string }) =>
      method === 'memory.layers'
        ? { ok: true, result: list }
        : { ok: false, error: { code: 'runtime_error', message: 'not in this fixture' } }
  })
}

function Section(): React.JSX.Element {
  return (
    <div className="p-4">
      <MemoryLayersSection />
    </div>
  )
}

// Mem0 mirroring and learning, GBrain with a failed start, Cognee that can only answer searches.
export const threeLayers = defineFixture({
  width: 720,
  setup: () => stubLayers({ layers: [mem0, gbrain, cognee], servers }),
  render: () => <Section />
})

// Nothing connected yet: only the form.
export const noLayers = defineFixture({
  width: 720,
  setup: () => stubLayers({ layers: [], servers }),
  render: () => <Section />
})

// No MCP servers at all: the hint to add one first.
export const noServers = defineFixture({
  width: 720,
  setup: () => stubLayers({ layers: [], servers: [] }),
  render: () => <Section />
})
