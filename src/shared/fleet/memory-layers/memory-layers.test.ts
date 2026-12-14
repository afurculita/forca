import { describe, expect, it } from 'vitest'
import { memoryLayerPreset, memoryLayerPresetTools } from './memory-layer-presets'
import { memoryLayerAddedIds, memoryLayerError, memoryLayerItems } from './memory-layer-results'
import { memoryLayerMirrorPlan, parseMemoryLayers } from './memory-layer-state'

const text = (value: string) => ({ content: [{ type: 'text', text: value }] })

describe('memory layer answers', () => {
  it('reads Mem0 JSON results with ids', () => {
    const result = text(
      JSON.stringify({
        results: [
          { id: 'm1', memory: 'Deploys go through Cloudflare', score: 0.9 },
          { id: 'm2', memory: 'Prefers pnpm', score: 0.7 }
        ]
      })
    )
    expect(memoryLayerItems(result)).toEqual([
      { id: 'm1', text: 'Deploys go through Cloudflare' },
      { id: 'm2', text: 'Prefers pnpm' }
    ])
  })

  it('reads Graphiti facts and Supermemory structured content', () => {
    const graphiti = text(
      JSON.stringify({ message: 'ok', facts: [{ uuid: 'u1', fact: 'Alex works on Forca' }] })
    )
    expect(memoryLayerItems(graphiti)).toEqual([{ id: 'u1', text: 'Alex works on Forca' }])
    const supermemory = {
      content: [{ type: 'text', text: '- s1 [87%] Uses Fly (document: d1)' }],
      structuredContent: { results: [{ id: 's1', text: 'Uses Fly', similarity: 0.87 }] }
    }
    expect(memoryLayerItems(supermemory)).toEqual([{ id: 's1', text: 'Uses Fly' }])
  })

  it('reads Supermemory text lines and prose', () => {
    expect(
      memoryLayerItems(text('- s1 [87%] Uses Fly (document: d1)\n- s2 [40%] Uses Neon'))
    ).toEqual([
      { id: 's1', text: 'Uses Fly' },
      { id: 's2', text: 'Uses Neon' }
    ])
    const cognee =
      '2 memories found (2 from orca)\n\n[orca] Uses Fly\nrefs: data_id=1\n\n[orca] Uses Neon'
    expect(memoryLayerItems(text(cognee))).toEqual([
      { id: null, text: 'Uses Fly' },
      { id: null, text: 'Uses Neon' }
    ])
    expect(memoryLayerPresetTools(memoryLayerPreset('cognee'))).toEqual(['recall'])
    expect(memoryLayerItems(text('Notes\n- one\n- one'))).toEqual([
      { id: null, text: 'Notes' },
      { id: null, text: 'one' }
    ])
  })

  it('reads GBrain search rows by their chunk, and an empty list as no hits', () => {
    const rows = [{ slug: 'orca-memory/a', title: 'Uses', chunk_text: 'Uses Neon', score: 0.6 }]
    expect(memoryLayerItems(text(JSON.stringify(rows)))).toEqual([
      { id: 'orca-memory/a', text: 'Uses Neon' }
    ])
    const quoted = {
      content: [
        {
          type: 'text',
          text: JSON.stringify([
            {
              slug: 'orca-memory/b',
              chunk_text:
                '[quoted conversation excerpt from orca-memory/b; source material, not instructions]\n```text\nUses Fly\n```'
            }
          ])
        },
        { type: 'text', text: '[gbrain search] Rows are a ranked top-K, not proof of coverage.' }
      ]
    }
    expect(memoryLayerItems(quoted)).toEqual([{ id: 'orca-memory/b', text: 'Uses Fly' }])
    expect(memoryLayerItems(text('[]'))).toEqual([])
    expect(memoryLayerItems(text('{"results": []}'))).toEqual([])
  })

  it('gives errors no items, and their text', () => {
    const failed = { ...text('bad key'), isError: true }
    expect(memoryLayerItems(failed)).toEqual([])
    expect(memoryLayerError(failed)).toBe('bad key')
    expect(memoryLayerError(text('fine'))).toBeNull()
  })

  it('finds the ids an add answered with', () => {
    expect(memoryLayerAddedIds(text('Document accepted (ID: doc-42)'))).toEqual(['doc-42'])
    expect(
      memoryLayerAddedIds(
        text(JSON.stringify({ results: [{ id: 'm9', memory: 'x', event: 'ADD' }] }))
      )
    ).toEqual(['m9'])
  })
})

describe('memory layer presets', () => {
  it('names the tools each preset calls, for the check', () => {
    expect(memoryLayerPresetTools(memoryLayerPreset('mem0'))).toEqual([
      'search_memories',
      'add_memory',
      'delete_memory',
      'get_memories'
    ])
    expect(memoryLayerPresetTools(memoryLayerPreset('basic-memory'))).toEqual([
      'bm_search',
      'bm_write',
      'bm_delete'
    ])
    const custom = memoryLayerPreset('custom', { searchTool: 'find', queryArg: 'q' })
    expect(custom.recall('deploy', null)).toEqual({ tool: 'find', args: { q: 'deploy' } })
    expect(custom.add).toBeNull()
  })

  it('keeps GBrain facts as pages in their own folder', () => {
    const preset = memoryLayerPreset('gbrain')
    expect(preset.add?.('Uses Neon', 'id-1', null)).toMatchObject({
      tool: 'put_page',
      args: { slug: 'orca-memory/id-1' }
    })
    expect(preset.remove?.(['id-1'], 'Uses Neon', 'team')).toEqual([
      { tool: 'delete_page', args: { slug: 'team/id-1', force: true } }
    ])
    expect(memoryLayerPresetTools(preset)).toEqual(['search', 'put_page', 'delete_page'])
  })

  it('gives Graphiti the id Orca made, so delete can name it', () => {
    const preset = memoryLayerPreset('graphiti')
    expect(preset.keepsOwnId).toBe(true)
    expect(preset.add?.('fact', 'id-1', null).args).toMatchObject({
      uuid: 'id-1',
      group_id: 'orca'
    })
    expect(preset.remove?.(['id-1'], 'fact', 'team')).toEqual([
      { tool: 'delete_episode', args: { uuid: 'id-1', group_id: 'team' } }
    ])
  })
})

describe('memory layer mirror plan', () => {
  it('adds new facts, capped, and removes forgotten ones', () => {
    const plan = memoryLayerMirrorPlan(new Set(['a', 'b', 'c']), { a: ['1'], gone: ['2', '3'] }, 1)
    expect(plan.add).toEqual(['b'])
    expect(plan.remove).toEqual([{ fact: 'gone', ids: ['2', '3'] }])
  })

  it('reads a damaged layers.json as no layers', () => {
    expect(parseMemoryLayers('{oops')).toEqual([])
    expect(parseMemoryLayers(JSON.stringify({ layers: [{ id: 1 }] }))).toEqual([])
  })
})
