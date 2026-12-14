import { createServer as createHttpServer, type Server as HttpServer } from 'node:http'
import { connect, type Server } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { decideAgentNetworkHost } from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { safeAgentNetworkAddress, AgentNetworkAddressRefused } from './agent-network-address-guard'
import { createAgentNetworkProxy } from './agent-network-proxy'
import { tokenFromProxyAuthorization } from './agent-network-proxy-core'

function portOf(address: ReturnType<Server['address']>): number {
  if (typeof address !== 'object' || address === null) {
    throw new Error('not listening on a port')
  }
  return address.port
}

const TOKEN = 'a'.repeat(48)
const basic = (user: string): string => `Basic ${Buffer.from(`${user}:x`).toString('base64')}`

/** Sends raw bytes and collects everything the proxy answers until it closes or `until` shows. */
function exchange(port: number, data: Buffer | string, until?: RegExp): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1')
    let out = Buffer.alloc(0)
    socket.on('data', (chunk) => {
      out = Buffer.concat([out, chunk])
      if (until?.test(out.toString('latin1'))) {
        socket.destroy()
        resolve(out.toString('latin1'))
      }
    })
    socket.on('close', () => resolve(out.toString('latin1')))
    socket.on('error', reject)
    socket.write(data)
  })
}

describe('website filter proxy', () => {
  let upstream: HttpServer
  let proxy: Server
  let proxyPort = 0
  let upstreamPort = 0
  const blocked: string[] = []

  beforeAll(async () => {
    upstream = createHttpServer((request, response) => response.end(`hello ${request.url}`))
    await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve))
    upstreamPort = portOf(upstream.address())
    proxy = createAgentNetworkProxy({
      session: async (token) =>
        token === TOKEN ? { sessionId: 's1', cwd: '/w', agent: 'claude' } : null,
      decide: async (_session, host) =>
        decideAgentNetworkHost({ allow: ['allowed.test'], deny: ['denied.test'] }, host),
      onBlocked: (_session, host, reason) => blocked.push(`${host}:${reason}`),
      // The real guard refuses loopback, so tests point allowed names at the local upstream.
      addressFor: async () => '127.0.0.1'
    })
    await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve))
    proxyPort = portOf(proxy.address())
  })
  afterAll(() => {
    proxy.close()
    upstream.close()
  })

  it('reads the token from the proxy user name', () => {
    expect(tokenFromProxyAuthorization(basic(TOKEN))).toBe(TOKEN)
    expect(tokenFromProxyAuthorization(undefined)).toBeNull()
  })

  it('asks for the token first, and refuses an unknown one', async () => {
    const none = await exchange(proxyPort, 'CONNECT allowed.test:443 HTTP/1.1\r\n\r\n')
    expect(none).toMatch(/^HTTP\/1.1 407/)
    expect(none).toContain('Proxy-Authenticate: Basic')
    const wrong = await exchange(
      proxyPort,
      `CONNECT allowed.test:443 HTTP/1.1\r\nProxy-Authorization: ${basic('b'.repeat(48))}\r\n\r\n`
    )
    expect(wrong).toMatch(/^HTTP\/1.1 407/)
  })

  it('tunnels an allowed CONNECT and refuses others with a reason', async () => {
    const tunnel = await exchange(
      proxyPort,
      `CONNECT allowed.test:${upstreamPort} HTTP/1.1\r\nProxy-Authorization: ${basic(TOKEN)}\r\n\r\nGET /t HTTP/1.1\r\nHost: allowed.test\r\nConnection: close\r\n\r\n`,
      /hello \/t/
    )
    expect(tunnel).toMatch(/^HTTP\/1.1 200 Connection Established/)
    expect(tunnel).toContain('hello /t')
    const refused = await exchange(
      proxyPort,
      `CONNECT example.com:443 HTTP/1.1\r\nProxy-Authorization: ${basic(TOKEN)}\r\n\r\n`
    )
    expect(refused).toMatch(/^HTTP\/1.1 403/)
    expect(refused).toContain('x-proxy-error: blocked-by-allowlist')
    const denied = await exchange(
      proxyPort,
      `CONNECT denied.test:443 HTTP/1.1\r\nProxy-Authorization: ${basic(TOKEN)}\r\n\r\n`
    )
    expect(denied).toContain('x-proxy-error: blocked-by-denylist')
    expect(blocked).toEqual(
      expect.arrayContaining(['example.com:not-allowed', 'denied.test:denied-by-rule'])
    )
  })

  it('forwards plain HTTP for an allowed host', async () => {
    const answer = await exchange(
      proxyPort,
      `GET http://allowed.test:${upstreamPort}/plain HTTP/1.1\r\nHost: allowed.test\r\nProxy-Authorization: ${basic(TOKEN)}\r\nConnection: close\r\n\r\n`,
      /hello \/plain/
    )
    expect(answer).toMatch(/^HTTP\/1.1 200/)
    const refused = await exchange(
      proxyPort,
      `GET http://example.com/ HTTP/1.1\r\nHost: example.com\r\nProxy-Authorization: ${basic(TOKEN)}\r\nConnection: close\r\n\r\n`
    )
    expect(refused).toMatch(/^HTTP\/1.1 403/)
  })

  it('speaks SOCKS5 with the token as user name', async () => {
    const user = Buffer.from(TOKEN)
    const host = Buffer.from('allowed.test')
    const port = Buffer.alloc(2)
    port.writeUInt16BE(upstreamPort)
    const hello = Buffer.concat([
      Buffer.from([5, 1, 2]),
      Buffer.from([1, user.length]),
      user,
      Buffer.from([1]),
      Buffer.from('x'),
      Buffer.from([5, 1, 0, 3, host.length]),
      host,
      port,
      Buffer.from('GET /socks HTTP/1.1\r\nHost: allowed.test\r\nConnection: close\r\n\r\n')
    ])
    const answer = await exchange(proxyPort, hello, /hello \/socks/)
    // Method choice, auth ok, then a success reply, then the tunnelled answer.
    expect([...Buffer.from(answer, 'latin1').subarray(0, 6)]).toEqual([5, 2, 1, 0, 5, 0])
    expect(answer).toContain('hello /socks')
    const blockedHost = Buffer.from('example.com')
    const refused = await exchange(
      proxyPort,
      Buffer.concat([
        Buffer.from([5, 1, 2, 1, user.length]),
        user,
        Buffer.from([1]),
        Buffer.from('x'),
        Buffer.from([5, 1, 0, 3, blockedHost.length]),
        blockedHost,
        Buffer.from([1, 187])
      ])
    )
    expect([...Buffer.from(refused, 'latin1').subarray(4, 6)]).toEqual([5, 2])
  })

  it('refuses a name that resolves to this computer or a metadata address', async () => {
    const lookup = (address: string) => async () => [
      { address, family: address.includes(':') ? 6 : 4 }
    ]
    for (const address of ['127.0.0.1', '169.254.169.254', '::1', '::ffff:127.0.0.1', '0.0.0.0']) {
      await expect(safeAgentNetworkAddress('evil.test', lookup(address))).rejects.toBeInstanceOf(
        AgentNetworkAddressRefused
      )
    }
    await expect(safeAgentNetworkAddress('ok.test', lookup('93.184.215.14'))).resolves.toBe(
      '93.184.215.14'
    )
    await expect(safeAgentNetworkAddress('169.254.169.254')).rejects.toBeInstanceOf(
      AgentNetworkAddressRefused
    )
  })
})
