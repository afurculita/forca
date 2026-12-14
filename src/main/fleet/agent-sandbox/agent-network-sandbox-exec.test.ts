// Runs real sandbox-exec with "Limit websites" on, through Forca's real filter and the real
// internet. Opt-in: FORCA_SANDBOX_E2E=1 on macOS. Run vitest with `< /dev/null`.
import { spawn } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import type { Server } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { agentSandboxPolicy } from '../../../shared/fleet/agent-sandbox/agent-sandbox-policy'
import {
  AGENT_NETWORK_DEFAULT_SITES,
  agentNetworkAgentSites,
  agentNetworkProxyEnv,
  decideAgentNetworkHost
} from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { buildSeatbeltProfile } from '../../../shared/fleet/agent-sandbox/seatbelt-profile'
import { seatbeltLaunch } from '../../../shared/fleet/agent-sandbox/seatbelt-launch'
import { createAgentNetworkProxy } from './agent-network-proxy'

function portOf(address: ReturnType<Server['address']>): number {
  if (typeof address !== 'object' || address === null) {
    throw new Error('not listening on a port')
  }
  return address.port
}

const enabled = process.platform === 'darwin' && process.env.FORCA_SANDBOX_E2E === '1'

const TOKEN = 'e'.repeat(48)
// Allowed by name, but they resolve to this computer and to the cloud metadata address.
const LOOPBACK_NAME = '127.0.0.1.nip.io'
const METADATA_NAME = '169.254.169.254.nip.io'

type Run = { code: number | null; out: string }

describe.skipIf(!enabled)('website filter under real sandbox-exec', () => {
  let proxy: Server
  let port = 0
  let cwd = ''
  const blocked: string[] = []

  const run = (script: string): Promise<Run> => {
    const policy = agentSandboxPolicy({
      home: homedir(),
      tmpDir: tmpdir(),
      userDataPath: null,
      env: process.env,
      sessionId: 'e2e-network',
      limitNetwork: true
    })
    const launch = seatbeltLaunch(
      buildSeatbeltProfile(policy),
      '/bin/sh',
      ['-c', script],
      agentNetworkProxyEnv(TOKEN, port)
    )
    // The proxy runs in this process, so the child must not block the event loop (no spawnSync).
    return new Promise((resolve) => {
      const child = spawn(launch.file, launch.args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 90_000
      })
      let out = ''
      child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString()))
      child.stderr.on('data', (chunk: Buffer) => (out += chunk.toString()))
      child.on('close', (code) => resolve({ code, out }))
    })
  }

  beforeAll(async () => {
    cwd = realpathSync(mkdtempSync(join(homedir(), '.forca-network-e2e-')))
    proxy = createAgentNetworkProxy({
      session: async (token) =>
        token === TOKEN ? { sessionId: 'e2e-network', cwd, agent: 'claude' } : null,
      decide: async (_session, host) =>
        decideAgentNetworkHost(
          {
            allow: [
              ...AGENT_NETWORK_DEFAULT_SITES,
              ...agentNetworkAgentSites('claude'),
              LOOPBACK_NAME,
              METADATA_NAME
            ],
            deny: []
          },
          host
        ),
      onBlocked: (_session, host, reason) => blocked.push(`${host}:${reason}`)
    })
    await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve))
    port = portOf(proxy.address())
  })
  afterAll(() => {
    proxy.close()
    rmSync(cwd, { recursive: true, force: true })
  })

  it('curl reaches an allowed registry', async () => {
    const result = await run("curl -sS -o /dev/null -w '%{http_code}' https://registry.npmjs.org/")
    expect(result.out).toBe('200')
  })

  it('curl gets the 403 reason for a site that is not listed', async () => {
    const result = await run('curl -sS -v https://example.com 2>&1')
    expect(result.code).not.toBe(0)
    expect(result.out).toMatch(/403/)
    expect(result.out).toContain('x-proxy-error: blocked-by-allowlist')
    expect(blocked).toContain('example.com:not-allowed')
  })

  it('a tool that ignores the proxy is blocked by the sandbox, not leaked', async () => {
    const result = await run("curl -sS --noproxy '*' --max-time 15 https://example.com")
    expect(result.code).not.toBe(0)
    expect(result.out).not.toContain('Example Domain')
  })

  it("Node's fetch goes through the filter with NODE_USE_ENV_PROXY", async () => {
    const script = (url: string): string =>
      `node -e "fetch('${url}').then(r => console.log('status', r.status), e => console.log('failed', e.cause?.code ?? e.message))"`
    const allowed = await run(script('https://registry.npmjs.org/left-pad'))
    expect(allowed.out).toContain('status 200')
    const refused = await run(script('https://example.com/'))
    expect(refused.out).not.toContain('status 200')
  })

  it('git and npm work through it', async () => {
    const git = await run('git ls-remote https://github.com/openai/codex HEAD')
    expect(git.out).toMatch(/^[0-9a-f]{40}\tHEAD/m)
    const npm = await run('npm view left-pad version')
    expect(npm.out.trim()).toBe('1.3.0')
  })

  it('SOCKS5 through ALL_PROXY reaches an allowed site', async () => {
    const result = await run(
      `curl -sS -o /dev/null -w '%{http_code}' --proxy "$ALL_PROXY" https://registry.npmjs.org/`
    )
    expect(result.out).toBe('200')
  })

  it('refuses an allowed name that resolves to this computer or the metadata address', async () => {
    for (const name of [LOOPBACK_NAME, METADATA_NAME]) {
      const result = await run(`curl -sS -v --max-time 15 http://${name}/ 2>&1`)
      expect(result.out).toContain('x-proxy-error: blocked-by-local-address')
      expect(blocked).toContain(`${name}:local-address`)
    }
  })
})
