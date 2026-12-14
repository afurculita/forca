import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatch } from '../dispatch/dispatch'
import { RuntimeClient } from '../runtime/client'

const reply = (result: unknown) => ({
  ok: true as const,
  id: 'mock-response',
  _meta: { runtimeId: 'mock-host' },
  result
})

function setup(results: Record<string, unknown>) {
  const client = new RuntimeClient('/mock/orca')
  const call = vi
    .spyOn(client, 'call')
    .mockImplementation(async (method: string) => reply(results[method]))
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  const run = (path: string[], flags: [string, string][], json = false, rawArgs?: string[]) =>
    dispatch(path, { client, flags: new Map(flags), cwd: '.', json, rawArgs })
  return { call, log, run }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('orca settings', () => {
  it('lists every setting, marking those the CLI cannot change', async () => {
    const { log, run } = setup({
      'settings.get': { settings: { compactWorktreeCards: true, agentCmdOverrides: {} } }
    })
    await run(['settings', 'get'], [])
    const text = String(log.mock.calls[0]?.[0])
    expect(text).toContain('compactWorktreeCards = true')
    expect(text).toContain('agentCmdOverrides (read-only) = {}')
    expect(text).toContain('minimaxEndpoint = (not set)')
  })

  it('shows one setting as JSON', async () => {
    const { log, run } = setup({ 'settings.get': { settings: { minimaxEndpoint: 'cn' } } })
    await run(['settings', 'get'], [['key', 'minimaxEndpoint']], true)
    expect(JSON.parse(String(log.mock.calls[0]?.[0])).result).toEqual({
      key: 'minimaxEndpoint',
      value: 'cn'
    })
  })

  it('refuses an unknown key before writing anything', async () => {
    const { call, run } = setup({})
    await expect(
      run(
        ['settings', 'set'],
        [
          ['key', 'compactWorktreecards'],
          ['value', 'true']
        ]
      )
    ).rejects.toThrow(/Close matches: compactWorktreeCards/)
    expect(call).not.toHaveBeenCalled()
  })

  it('writes one key and prints its new value', async () => {
    const { call, log, run } = setup({
      'settings.update': { settings: { compactWorktreeCards: false } }
    })
    await run(
      ['settings', 'set'],
      [
        ['key', 'compactWorktreeCards'],
        ['value', 'false']
      ]
    )
    expect(call).toHaveBeenCalledWith(
      'settings.update',
      { compactWorktreeCards: false },
      { timeoutMs: 15_000 }
    )
    expect(log.mock.calls[0]?.[0]).toBe('compactWorktreeCards = false')
  })
})

describe('orca mcp add and remove', () => {
  const servers = [
    { id: 'srv-files-01', name: 'files', transport: 'command' },
    { id: 'srv-docs-001', name: 'docs', transport: 'http' }
  ]

  it('adds a command server from the words after --', async () => {
    const { call, log, run } = setup({ 'mcpServers.add': { server: servers[0] } })
    await run(['mcp', 'add'], [['name', 'files']], false, [
      'mcp',
      'add',
      'files',
      '--',
      'npx',
      'srv'
    ])
    expect(call).toHaveBeenCalledWith(
      'mcpServers.add',
      { config: { name: 'files', command: 'npx', args: ['srv'], env: [] } },
      { timeoutMs: 30_000 }
    )
    expect(log.mock.calls[0]?.[0]).toBe('Added MCP server files (command, id srv-files-01).')
  })

  it('removes a server by name or id', async () => {
    const { call, run } = setup({
      'mcpServers.list': { servers },
      'mcpServers.remove': { removed: 'srv-docs-001' }
    })
    await run(['mcp', 'remove'], [['name', 'docs']])
    await run(['mcp', 'remove'], [['name', 'srv-docs-001']])
    const removes = call.mock.calls.filter(([method]) => method === 'mcpServers.remove')
    expect(removes.map(([, params]) => params)).toEqual([
      { id: 'srv-docs-001' },
      { id: 'srv-docs-001' }
    ])
  })

  it('names close matches for a server that does not exist', async () => {
    const { run } = setup({ 'mcpServers.list': { servers } })
    await expect(run(['mcp', 'remove'], [['name', 'file']])).rejects.toThrow(
      'No MCP server named file. Close matches: files.'
    )
  })
})

describe('orca keybindings reload', () => {
  it('prints the file, the count and each problem', async () => {
    const { log, run } = setup({
      'fleetKeybindings.reload': {
        path: '/home/me/.orca/keybindings.json',
        exists: true,
        overrideCount: 2,
        diagnostics: [{ severity: 'warning', message: 'Unknown key', actionId: 'tab.next' }]
      }
    })
    await run(['keybindings', 'reload'], [])
    expect(log.mock.calls[0]?.[0]).toBe(
      'Reloaded shortcuts from /home/me/.orca/keybindings.json (2 custom).\nwarning (tab.next): Unknown key'
    )
  })
})
