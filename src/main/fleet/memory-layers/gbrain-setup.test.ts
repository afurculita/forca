import type * as Fs from 'node:fs'
import type * as FsPromises from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type * as Layers from './memory-layers'

const files = new Set<string>()
const runProcess = vi.fn()
const addMcpServers = vi.fn()
const readHostEntries = vi.fn()
const changeMemoryLayers = vi.fn()
const readMemoryLayers = vi.fn()
const checkMemoryLayer = vi.fn()

vi.mock('node:fs', async (actual) => ({
  ...(await actual<typeof Fs>()),
  existsSync: (file: string) => files.has(file)
}))
vi.mock('node:fs/promises', async (actual) => ({
  ...(await actual<typeof FsPromises>()),
  mkdir: vi.fn(async () => undefined),
  realpath: async (file: string) => `${file}.real`
}))
vi.mock('@orca/process-host', () => ({ runProcess }))
vi.mock('../../mcp-servers/mcp-host-list-add', () => ({ addMcpServers }))
vi.mock('../../mcp-servers/mcp-host-list', () => ({ readHostEntries }))
vi.mock('../../mcp-servers/mcp-host-list-folder', () => ({ mcpHostListFolder: () => '/hosts' }))
vi.mock('./memory-layers-runtime', () => ({ kickMemoryLayerMirror: vi.fn() }))
vi.mock('./memory-layers', async (actual) => ({
  ...(await actual<typeof Layers>()),
  changeMemoryLayers,
  readMemoryLayers,
  checkMemoryLayer
}))

const bun = join(homedir(), '.bun', 'bin', 'bun')
const gbrainHome = join(homedir(), '.orca', 'tools', 'gbrain')

beforeEach(() => {
  files.clear()
  vi.clearAllMocks()
  runProcess.mockImplementation(async (spec: { program: string; args: string[] }) => {
    // The installer makes Bun; cloning makes GBrain's cli.ts.
    if (spec.program === '/bin/bash') {
      files.add(bun)
    }
    if (spec.program === 'git') {
      files.add(join(gbrainHome, 'src', 'cli.ts'))
    }
    return { code: 0, stdout: '', stderr: '', timedOut: false, signal: null }
  })
  readHostEntries.mockResolvedValue({ entries: [] })
  addMcpServers.mockResolvedValue([{ id: 'srv-1', name: 'GBrain' }])
  readMemoryLayers.mockResolvedValue([])
  checkMemoryLayer.mockResolvedValue([])
  changeMemoryLayers.mockResolvedValue(undefined)
  vi.stubEnv('PATH', '/usr/bin')
})

describe('one-click GBrain', () => {
  it('installs what is missing, adds the server off for agents, and connects it', async () => {
    const { setUpGbrain } = await import('./gbrain-setup')
    const result = await setUpGbrain()
    expect(result.done).toEqual([
      'bun-installed',
      'gbrain-installed',
      'brain-created',
      'server-added',
      'layer-connected'
    ])
    const ran = runProcess.mock.calls.map(([spec]) => [spec.program, ...spec.args].join(' '))
    expect(ran).toEqual([
      '/bin/bash -c curl -fsSL https://bun.sh/install | bash',
      `git clone --depth 1 https://github.com/garrytan/gbrain.git ${gbrainHome}`,
      `${bun} install`,
      `${bun} link`,
      `${bun} ${join(gbrainHome, 'src', 'cli.ts')} init --pglite`
    ])
    const [[servers, options]] = addMcpServers.mock.calls
    expect(servers).toEqual([
      { name: 'GBrain', command: bun, args: [join(gbrainHome, 'src', 'cli.ts'), 'serve'] }
    ])
    expect(options.agentsOff).toContain('claude')
    const change = changeMemoryLayers.mock.calls[0][0]
    const { layers } = change([])
    expect(layers[0]).toMatchObject({
      serverId: 'srv-1',
      preset: 'gbrain',
      recall: true,
      mirror: true,
      scopes: 'you'
    })
  })

  it('changes nothing this computer already has', async () => {
    const linked = join(homedir(), '.bun', 'bin', 'gbrain')
    files
      .add(bun)
      .add(linked)
      .add(join(homedir(), '.gbrain', 'config.json'))
    readHostEntries.mockResolvedValue({
      entries: [
        {
          id: 'srv-9',
          server: { name: 'brain', command: bun, args: ['/x/gbrain/src/cli.ts', 'serve'] }
        }
      ]
    })
    readMemoryLayers.mockResolvedValue([{ preset: 'gbrain', serverId: 'srv-9' }])
    const { setUpGbrain } = await import('./gbrain-setup')
    expect(await setUpGbrain()).toEqual({ done: [], serverName: 'brain' })
    expect(runProcess).not.toHaveBeenCalled()
    expect(addMcpServers).not.toHaveBeenCalled()
    expect(changeMemoryLayers).not.toHaveBeenCalled()
  })

  it('stops with what failed when a step fails', async () => {
    runProcess.mockResolvedValue({ code: 1, stdout: '', stderr: 'no network', timedOut: false })
    const { setUpGbrain } = await import('./gbrain-setup')
    await expect(setUpGbrain()).rejects.toThrow('Installing Bun failed: no network')
  })
})
