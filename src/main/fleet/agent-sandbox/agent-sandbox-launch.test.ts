import { describe, expect, it, vi } from 'vitest'

vi.mock('./agent-sandbox-store', () => ({
  agentSandboxSettingsNow: () => ({ enabled: true, passes: {} }),
  loadAgentSandboxSettings: () => Promise.resolve({ enabled: true, passes: {} }),
  takeAgentSandboxPass: (id: string | undefined) => id === 'with-pass'
}))

const { sandboxProviderSpawnSpec, sandboxTerminalLaunch } = await import('./agent-sandbox-launch')

const owner = ['--cli-input-fd7', '1000', '2000', 'session', 'stdin-end', '--']
const spec = (command: string, env: Record<string, string> = {}) => ({
  program: '/app/orca-provider-exec',
  command,
  args: [...owner, command, '--print', 'hi'],
  env: { HOME: '/Users/ada', ...env },
  supervised: true
})

describe.runIf(process.platform === 'darwin')('agent sandbox launch', () => {
  it('sandboxes the agent inside Forca’s owner, which keeps its own argv', () => {
    const wrapped = sandboxProviderSpawnSpec(spec('/bin/claude'))
    expect(wrapped.program).toBe('/app/orca-provider-exec')
    expect(wrapped.args.slice(0, 6)).toEqual(owner)
    expect(wrapped.command).toBe('/bin/sh')
    // The legacy supervisor runs `command` with args.slice(7): the same sandboxed launch.
    expect(wrapped.args[6]).toBe('/bin/sh')
    expect(wrapped.args.slice(-4)).toEqual(['--', '/bin/claude', '--print', 'hi'])
    expect(wrapped.args).toContain('-DHOME_ROOT=/Users/ada')
  })

  it('leaves Codex, a nested start and a chat with a pass outside', () => {
    expect(sandboxProviderSpawnSpec(spec('/opt/bin/codex')).command).toBe('/opt/bin/codex')
    expect(sandboxProviderSpawnSpec(spec('/bin/claude', { FORCA_SANDBOXED: '1' })).command).toBe(
      '/bin/claude'
    )
    expect(
      sandboxProviderSpawnSpec(spec('/bin/claude', { ORCA_AGENT_SESSION_ID: 'with-pass' })).command
    ).toBe('/bin/claude')
  })

  it('keeps login(1) outermost for a terminal agent and wraps only what it runs', () => {
    const login = { file: '/usr/bin/login', args: ['-flpq', 'ada', '/bin/bash', '-c', 'x'] }
    const wrapped = sandboxTerminalLaunch(login, 'claude', { HOME: '/Users/ada' })
    expect(wrapped.file).toBe('/usr/bin/login')
    expect(wrapped.args.slice(0, 3)).toEqual(['-flpq', 'ada', '/bin/sh'])
    expect(wrapped.args.slice(-4)).toEqual(['--', '/bin/bash', '-c', 'x'])
    expect(sandboxTerminalLaunch(login, undefined, {})).toBe(login)
    expect(sandboxTerminalLaunch(login, 'codex', {})).toBe(login)
  })
})
