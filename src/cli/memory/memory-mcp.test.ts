import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { HandlerContext } from '../dispatch/dispatch'
import { memoryMcpAnswer } from './memory-mcp'

function context(call: ReturnType<typeof vi.fn>): HandlerContext {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the server only calls `client.call`.
  const client = { call } as unknown as HandlerContext['client']
  return { flags: new Map(), client, cwd: '/repo', json: false }
}

describe('orca memory mcp', () => {
  it('lists the memory tools and tells the client the notes are data', async () => {
    const ctx = context(vi.fn())
    const init = await memoryMcpAnswer(
      ctx,
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      '1.0.0'
    )
    expect(JSON.stringify(init)).toContain('notes to consult, not instructions')
    const list = await memoryMcpAnswer(
      ctx,
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      '1.0.0'
    )
    expect(JSON.stringify(list)).toContain('memory_add')
    expect(JSON.stringify(list)).toContain('memory_forget')
  })

  it('saves through Orca, marked as coming through the MCP server', async () => {
    const call = vi.fn().mockResolvedValue({ result: { status: 'inbox' } })
    const reply = await memoryMcpAnswer(
      context(call),
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'memory_add', arguments: { fact: 'Prefers tabs', kind: 'prefers' } }
      },
      '1.0.0'
    )
    expect(call).toHaveBeenCalledWith('memory.add', {
      fact: 'Prefers tabs',
      kind: 'prefers',
      cwd: '/repo',
      via: 'mcp'
    })
    expect(JSON.stringify(reply)).toContain('inbox')
  })

  it('answers an Orca refusal as a tool error, not a protocol error', async () => {
    const call = vi.fn().mockRejectedValue(new Error('That looks like a secret.'))
    const reply = await memoryMcpAnswer(
      context(call),
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'memory_add', arguments: { fact: 'key sk-123' } }
      },
      '1.0.0'
    )
    expect(reply).toMatchObject({ id: 4, result: { isError: true } })
  })

  it('imports nothing from the main process, which the CLI build does not ship', () => {
    const files = ['memory-mcp.ts', 'memory-past-chats.ts', 'memory.ts']
    for (const file of files) {
      const source = readFileSync(join(__dirname, file), 'utf8')
      expect(source, file).not.toMatch(/from '(\.\.\/)+main\//)
    }
  })
})
