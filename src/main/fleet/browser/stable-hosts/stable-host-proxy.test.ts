import http, { type Server } from 'node:http'
import net from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StableHostRoute } from './stable-host-routes'
import { createStableHostServer, rewriteLocation } from './stable-host-proxy'

vi.mock('../../../i18n/main-i18n', () => ({
  translateMain: (_key: string, fallback: string, vars?: Record<string, string>) =>
    fallback.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => vars?.[name] ?? '')
}))

const servers: Server[] = []

function listen(server: Server): Promise<number> {
  servers.push(server)
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve(typeof address === 'object' && address ? address.port : 0)
    })
  })
}

function get(
  port: number,
  host: string,
  path = '/'
): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path, headers: { host } }, (response) => {
        let body = ''
        response.setEncoding('utf8')
        response.on('data', (chunk: string) => (body += chunk))
        response.on('end', () =>
          resolve({ status: response.statusCode ?? 0, body, headers: response.headers })
        )
      })
      .on('error', reject)
  })
}

afterEach(() => {
  for (const server of servers.splice(0)) {
    server.close()
  }
})

function route(port: number | null): StableHostRoute {
  return {
    worktreeId: 'r::/a',
    worktreeName: 'feat',
    port,
    connectHost: '127.0.0.1',
    protocol: 'http'
  }
}

describe('stable host proxy', () => {
  it('forwards to the workspace server and sends redirects back to the stable name', async () => {
    const seen: http.IncomingHttpHeaders[] = []
    const target = http.createServer((request, response) => {
      seen.push(request.headers)
      if (request.url === '/go') {
        response.writeHead(302, { location: `http://localhost:${targetPort}/login?x=1` })
        response.end()
        return
      }
      response.end(`hello ${request.url}`)
    })
    const targetPort = await listen(target)
    const onConnectFailed = vi.fn()
    const proxyPort = await listen(
      createStableHostServer({
        resolve: async (host) => (host === 'feat.app.forca.localhost' ? route(targetPort) : null),
        onConnectFailed
      })
    )
    const stableHost = `feat.app.forca.localhost:${proxyPort}`

    const page = await get(proxyPort, stableHost, '/a?b=1')
    expect(page).toMatchObject({ status: 200, body: 'hello /a?b=1' })
    expect(seen[0]).toMatchObject({
      host: `localhost:${targetPort}`,
      'x-forwarded-host': stableHost,
      'x-forwarded-proto': 'http'
    })
    const redirect = await get(proxyPort, stableHost, '/go')
    expect(redirect.headers.location).toBe(`http://${stableHost}/login?x=1`)
    expect(onConnectFailed).not.toHaveBeenCalled()
  })

  it('answers with its own page when nothing runs or the name is unknown', async () => {
    const proxyPort = await listen(
      createStableHostServer({
        resolve: async (host) => (host === 'feat.app.forca.localhost' ? route(null) : null),
        onConnectFailed: () => {}
      })
    )
    const down = await get(proxyPort, `feat.app.forca.localhost:${proxyPort}`)
    expect(down.status).toBe(503)
    expect(down.body).toContain('Nothing runs in feat yet')
    expect(down.body).toContain('http-equiv="refresh"')
    expect(down.headers['cache-control']).toBe('no-store')

    const unknown = await get(proxyPort, `other.app.forca.localhost:${proxyPort}`)
    expect(unknown.status).toBe(404)
    const notStable = await get(proxyPort, `localhost:${proxyPort}`)
    expect(notStable.status).toBe(404)
  })

  it('reports a server that stopped answering', async () => {
    const closed = http.createServer()
    const closedPort = await listen(closed)
    closed.close()
    const onConnectFailed = vi.fn()
    const proxyPort = await listen(
      createStableHostServer({ resolve: async () => route(closedPort), onConnectFailed })
    )
    const answer = await get(proxyPort, `feat.app.forca.localhost:${proxyPort}`)
    expect(answer.status).toBe(502)
    expect(onConnectFailed).toHaveBeenCalled()
  })

  it('passes websocket upgrades through', async () => {
    const target = http.createServer()
    target.on('upgrade', (request, socket) => {
      socket.end(`HTTP/1.1 101 Switching Protocols\r\nx-path: ${request.url}\r\n\r\n`)
    })
    const targetPort = await listen(target)
    const proxyPort = await listen(
      createStableHostServer({ resolve: async () => route(targetPort), onConnectFailed: () => {} })
    )
    const reply = await new Promise<string>((resolve) => {
      const socket = net.connect(proxyPort, '127.0.0.1', () => {
        socket.write(
          `GET /hmr HTTP/1.1\r\nhost: feat.app.forca.localhost:${proxyPort}\r\nconnection: upgrade\r\nupgrade: websocket\r\n\r\n`
        )
      })
      let text = ''
      socket.setEncoding('utf8')
      socket.on('data', (chunk: string) => (text += chunk))
      socket.on('end', () => resolve(text))
    })
    expect(reply).toContain('101 Switching Protocols')
    expect(reply).toContain('x-path: /hmr')
  })
})

describe('rewriteLocation', () => {
  it('only rewrites redirects to the server itself', () => {
    const target = { port: 5173 }
    expect(rewriteLocation('http://127.0.0.1:5173/x', target, 'a.b.forca.localhost:1')).toBe(
      'http://a.b.forca.localhost:1/x'
    )
    expect(rewriteLocation('http://localhost:3000/x', target, 'h')).toBe('http://localhost:3000/x')
    expect(rewriteLocation('https://example.com/', target, 'h')).toBe('https://example.com/')
    expect(rewriteLocation('/relative', target, 'h')).toBe('/relative')
  })
})
