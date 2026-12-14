import { describe, expect, it } from 'vitest'
import { agentSandboxPolicy, agentSandboxTag, sandboxRealPath } from './agent-sandbox-policy'
import { buildSeatbeltProfile } from './seatbelt-profile'
import { seatbeltLaunch } from './seatbelt-launch'

const inputs = {
  home: '/Users/ada',
  tmpDir: '/var/folders/xy/abc123/T/',
  userDataPath: '/Users/ada/Library/Application Support/orca',
  env: {
    CLAUDE_CONFIG_DIR: '/Users/ada/Library/Application Support/orca/claude-profiles/p1/home',
    XDG_CONFIG_HOME: '/Users/ada/.config',
    GEMINI_HOME: '/Users/ada'
  },
  sessionId: 'chat-1'
}

describe('Seatbelt profile', () => {
  it('matches the reviewed profile for fixed inputs', async () => {
    const profile = buildSeatbeltProfile(agentSandboxPolicy(inputs))
    await expect(profile.text).toMatchFileSnapshot('./__snapshots__/seatbelt-profile.sbpl')
    await expect(
      profile.params.map(([key, value]) => `${key}=${value}`).join('\n')
    ).toMatchFileSnapshot('./__snapshots__/seatbelt-profile-params.txt')
  })

  it('passes folder names as parameters, so a name cannot change the rules', () => {
    const hostile = '/Users/ada/x") (allow default) ("'
    const profile = buildSeatbeltProfile(
      agentSandboxPolicy({
        ...inputs,
        home: hostile,
        env: { CLAUDE_CONFIG_DIR: hostile }
      })
    )
    expect(profile.text).not.toContain('(allow default)')
    expect(profile.params.some(([, value]) => value.startsWith(hostile))).toBe(true)
    // A chat id is the only free text in the profile; it is reduced to a safe tag.
    expect(agentSandboxTag('a") (allow default) ("')).toBe('FORCA_SBX_aallowdefault')
  })

  it('never makes the home folder writable through an agent home variable', () => {
    const policy = agentSandboxPolicy(inputs)
    expect(policy.writableRoots).not.toContain('/Users/ada')
    expect(policy.writableRoots).not.toContain('/Users/ada/.config')
    expect(policy.writableRoots).toContain('/private/var/folders/xy/abc123')
  })

  it('maps macOS aliases to the real paths Seatbelt matches', () => {
    expect(sandboxRealPath('/tmp/')).toBe('/private/tmp')
    expect(sandboxRealPath('/var/folders/a/T')).toBe('/private/var/folders/a/T')
    expect(sandboxRealPath('/variable')).toBe('/variable')
  })

  it('runs the program after the parameters and a `--`', () => {
    const launch = seatbeltLaunch({ text: '(version 1)', params: [['A', '/a']] }, '/bin/zsh', [
      '-l'
    ])
    expect(launch.file).toBe('/bin/sh')
    expect(launch.args.slice(2)).toEqual([
      'forca-sandbox',
      '(version 1)',
      '-DA=/a',
      '--',
      '/bin/zsh',
      '-l'
    ])
    const withEnv = seatbeltLaunch({ text: '', params: [] }, '/bin/zsh', ['-l'], [['K', 'v']])
    expect(withEnv.args.slice(-5)).toEqual(['--', '/usr/bin/env', 'K=v', '/bin/zsh', '-l'])
  })

  it('with "Limit websites" on, reaches only this Mac: the proxy, local servers and sockets', async () => {
    const open = buildSeatbeltProfile(agentSandboxPolicy(inputs)).text
    expect(open).toContain('(allow network*)')
    const limited = buildSeatbeltProfile(agentSandboxPolicy({ ...inputs, limitNetwork: true })).text
    expect(limited).not.toContain('(allow network*)')
    expect(limited).toContain('(allow network-outbound (remote ip "localhost:*"))')
    expect(limited).not.toMatch(/network-outbound \(remote ip "\*/)
    await expect(limited).toMatchFileSnapshot('./__snapshots__/seatbelt-profile-limited.sbpl')
  })
})
