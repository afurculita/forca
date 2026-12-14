import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type * as KeeperModule from './agent-network-keeper'
import type * as SessionsModule from './agent-network-sessions'

const home = mkdtempSync(join(tmpdir(), 'forca-network-keeper-'))
const realHome = process.env.HOME

type Process = { keeper: typeof KeeperModule; sessions: typeof SessionsModule }

/** Fresh copies of the keeper and its sessions, like another Forca process on the same Mac. */
async function freshProcess(): Promise<Process> {
  vi.resetModules()
  return {
    keeper: await import('./agent-network-keeper'),
    sessions: await import('./agent-network-sessions')
  }
}

function connectThrough(port: number, token: string, host: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1')
    let out = ''
    socket.on('data', (chunk) => (out += chunk.toString()))
    socket.on('close', () => resolve(out))
    socket.on('error', reject)
    const auth = Buffer.from(`${token}:x`).toString('base64')
    socket.write(`CONNECT ${host}:443 HTTP/1.1\r\nProxy-Authorization: Basic ${auth}\r\n\r\n`)
  })
}

async function waitFor<T>(read: () => T | null | undefined): Promise<T> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const value = read()
    if (value) {
      return value
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('timed out')
}

describe.runIf(process.platform === 'darwin')('website filter keeper', () => {
  beforeAll(() => {
    process.env.HOME = home
    mkdirSync(join(home, '.orca'), { recursive: true })
    writeFileSync(
      join(home, '.orca', 'fleet-agent-sandbox.json'),
      JSON.stringify({
        enabled: true,
        limitNetwork: true,
        sites: ['docs.example.org']
      })
    )
  })
  afterAll(() => {
    process.env.HOME = realHome
    rmSync(home, { recursive: true, force: true })
  })

  it('chooses one port, serves a session by its token, and leaves a file per block', async () => {
    const { keeper, sessions } = await freshProcess()
    const port = await keeper.ensureAgentNetworkProxy()
    expect(port).toBeGreaterThan(1024)
    const saved = JSON.parse(
      readFileSync(join(home, '.orca', 'fleet-agent-network', 'proxy.json'), 'utf8')
    )
    expect(saved).toEqual({ port })
    expect(keeper.agentNetworkProxyPortNow()).toBe(port)

    const token = sessions.registerAgentNetworkSession({
      sessionId: 'chat-1',
      cwd: home,
      agent: 'claude'
    })
    expect(token).toMatch(/^[a-f0-9]{48}$/)
    const blocked = await connectThrough(port ?? 0, token, 'not-listed.example.com')
    expect(blocked).toContain('x-proxy-error: blocked-by-allowlist')
    const blocks = join(home, '.orca', 'fleet-agent-network', 'blocks')
    const name = await waitFor(() => readdirSync(blocks)[0])
    expect(JSON.parse(readFileSync(join(blocks, name), 'utf8'))).toMatchObject({
      sessionId: 'chat-1',
      host: 'not-listed.example.com',
      reason: 'not-allowed'
    })
    // The session file lets another process answer for the same token.
    expect(await sessions.agentNetworkSessionCwd('chat-1')).toBe(home)

    // A second process finds the port taken by Forca and keeps it; when the first one goes away,
    // the second takes the same port, so running agents keep their proxy address.
    const { keeper: other } = await freshProcess()
    expect(await other.ensureAgentNetworkProxy()).toBe(port)
    expect(other.agentNetworkServerForTests()).toBeNull()
    await new Promise<void>((resolve) =>
      keeper.agentNetworkServerForTests()?.close(() => resolve())
    )
    await other.ensureAgentNetworkProxy()
    expect(other.agentNetworkServerForTests()).not.toBeNull()
    const again = await connectThrough(port ?? 0, token, 'docs.example.org')
    // Allowed by the user's list: past the filter (the dial may fail offline, never a 403/407).
    expect(again).not.toMatch(/^HTTP\/1.1 40[37]/)
    other.agentNetworkServerForTests()?.close()
  })
})
