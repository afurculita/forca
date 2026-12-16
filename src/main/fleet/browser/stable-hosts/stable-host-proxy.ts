// Forca fork (LOCAL-258): the proxy behind `*.forca.localhost`. It listens on loopback on one fixed
// port and forwards each request to the port the name's workspace serves on right now. LOCAL-259
// runs a second one over https on the same names, with Forca's own certificate.
import http, { type IncomingMessage, type ServerResponse } from 'node:http'
import https from 'node:https'
import net from 'node:net'
import type { Duplex } from 'node:stream'
import { isStableHostName } from '../../../../shared/fleet/stable-hosts'
import type { StableHostRoute } from './stable-host-routes'
import { stableHostPage } from './stable-host-pages'

export type StableHostProxyDeps = {
  resolve: (host: string) => Promise<StableHostRoute | null>
  onConnectFailed: () => void
}

type Scheme = 'http' | 'https'

function hostnameOf(request: IncomingMessage): string {
  const raw = String(request.headers.host ?? '').toLowerCase()
  return raw.startsWith('[') ? raw.slice(0, raw.indexOf(']') + 1) : (raw.split(':')[0] ?? '')
}

function headersFor(
  request: IncomingMessage,
  route: StableHostRoute,
  scheme: Scheme
): http.OutgoingHttpHeaders {
  const headers: http.OutgoingHttpHeaders = { ...request.headers }
  // Dev servers check Host; origin checks like Next.js Server Actions read the forwarded host.
  headers['x-forwarded-host'] = request.headers.host
  headers['x-forwarded-proto'] = scheme
  headers.host = `localhost:${route.port}`
  return headers
}

/** A redirect to the server's own address goes back to the stable name instead. */
export function rewriteLocation(
  location: string,
  route: { port: number | null },
  stableHost: string,
  scheme: Scheme = 'http'
): string {
  try {
    const url = new URL(location)
    const loopback = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(url.hostname)
    if (!loopback || Number(url.port) !== route.port) {
      return location
    }
    return `${scheme}://${stableHost}${url.pathname}${url.search}${url.hash}`
  } catch {
    return location
  }
}

function sendPage(response: ServerResponse, status: number, html: string): void {
  response.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store'
  })
  response.end(html)
}

async function handleRequest(
  deps: StableHostProxyDeps,
  scheme: Scheme,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  const host = hostnameOf(request)
  const route = isStableHostName(host) ? await deps.resolve(host) : null
  if (!route) {
    sendPage(response, 404, stableHostPage({ kind: 'unknown', host }))
    return
  }
  if (route.port === null) {
    sendPage(response, 503, stableHostPage({ kind: 'down', host, name: route.worktreeName }))
    return
  }
  const options = {
    hostname: route.connectHost,
    port: route.port,
    path: request.url || '/',
    method: request.method,
    headers: headersFor(request, route, scheme),
    // A dev server's https certificate is its own; the hop never leaves this machine.
    rejectUnauthorized: false
  }
  const upstream = route.protocol === 'https' ? https.request(options) : http.request(options)
  request.on('error', () => upstream.destroy())
  response.on('error', () => upstream.destroy())
  upstream.on('response', (answer) => {
    answer.on('error', () => response.destroy())
    const headers = { ...answer.headers }
    if (typeof headers.location === 'string') {
      headers.location = rewriteLocation(
        headers.location,
        route,
        String(request.headers.host),
        scheme
      )
    }
    response.writeHead(answer.statusCode ?? 502, headers)
    answer.pipe(response)
  })
  upstream.on('error', () => {
    deps.onConnectFailed()
    if (response.headersSent) {
      response.destroy()
      return
    }
    sendPage(response, 502, stableHostPage({ kind: 'down', host, name: route.worktreeName }))
  })
  request.pipe(upstream)
}

async function handleUpgrade(
  deps: StableHostProxyDeps,
  scheme: Scheme,
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer
): Promise<void> {
  socket.on('error', () => socket.destroy())
  const host = hostnameOf(request)
  const route = isStableHostName(host) ? await deps.resolve(host) : null
  if (!route || route.port === null) {
    socket.end('HTTP/1.1 503 Service Unavailable\r\nconnection: close\r\n\r\n')
    return
  }
  const target = net.connect(route.port, route.connectHost, () => {
    const lines = [`${request.method ?? 'GET'} ${request.url || '/'} HTTP/${request.httpVersion}`]
    for (const [name, value] of Object.entries(headersFor(request, route, scheme))) {
      for (const entry of Array.isArray(value) ? value : [value]) {
        if (entry !== undefined) {
          lines.push(`${name}: ${entry}`)
        }
      }
    }
    target.write(`${lines.join('\r\n')}\r\n\r\n`)
    if (head.length > 0) {
      target.write(head)
    }
    target.pipe(socket)
    socket.pipe(target)
  })
  target.on('error', () => {
    deps.onConnectFailed()
    socket.destroy()
  })
  socket.on('close', () => target.destroy())
}

/** Plain http, or https with Forca's own certificate when `tls` is given. */
export function createStableHostServer(
  deps: StableHostProxyDeps,
  tls?: { key: string; cert: string }
): net.Server {
  const scheme: Scheme = tls ? 'https' : 'http'
  const onRequest = (request: IncomingMessage, response: ServerResponse): void => {
    void handleRequest(deps, scheme, request, response).catch(() => {
      if (!response.headersSent) {
        response.writeHead(500)
      }
      response.end()
    })
  }
  const server = tls ? https.createServer(tls, onRequest) : http.createServer(onRequest)
  server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    void handleUpgrade(deps, scheme, request, socket, head).catch(() => socket.destroy())
  })
  return server
}
