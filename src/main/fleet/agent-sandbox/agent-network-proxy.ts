// Forca fork: the website filter sandboxed agents reach the internet through
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). One localhost port speaks HTTP (CONNECT
// and plain requests) and SOCKS5, told apart by the first byte. Each session names itself with a
// secret token as the proxy user name. Anything unknown is refused: no token, no session, no site.
// Design from sandbox-runtime's http-proxy.ts / socks-proxy.ts and Codex's network proxy (403 with
// `x-proxy-error: blocked-by-allowlist`); see src/shared/fleet/agent-sandbox/NOTICE.
import { createServer as createHttpServer, request as httpRequest } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer, type Server, type Socket } from 'node:net'
import {
  AGENT_NETWORK_PROXY_HEALTH_HEADER,
  AGENT_NETWORK_PROXY_HEALTH_PATH,
  blockedText,
  check,
  dial,
  errorHeader,
  HOP_HEADERS,
  pipeBoth,
  tokenFromProxyAuthorization,
  validPort,
  type AgentNetworkProxyDeps,
  type Check
} from './agent-network-proxy-core'
import { onSocks, SOCKS_VERSION } from './agent-network-socks'

/** `host:port` from a CONNECT target, with IPv6 brackets removed. */
function splitHostPort(target: string, fallbackPort: number): { host: string; port: number } {
  const bracketed = /^\[([^\]]+)\](?::(\d+))?$/.exec(target)
  if (bracketed) {
    return {
      host: bracketed[1] ?? '',
      port: Number(bracketed[2] ?? fallbackPort)
    }
  }
  const index = target.lastIndexOf(':')
  if (index > 0 && !target.slice(0, index).includes(':')) {
    return {
      host: target.slice(0, index),
      port: Number(target.slice(index + 1))
    }
  }
  return { host: target, port: fallbackPort }
}

function refuseRaw(socket: Socket, result: Exclude<Check, { ok: true }>, host: string): void {
  if (result.status === 407) {
    socket.end(
      'HTTP/1.1 407 Proxy Authentication Required\r\nProxy-Authenticate: Basic realm="Forca"\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'
    )
    return
  }
  const body = blockedText(host, result.reason)
  socket.end(
    `HTTP/1.1 403 Forbidden\r\nx-proxy-error: ${errorHeader(result.reason)}\r\nContent-Type: text/plain\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`
  )
}

async function onConnect(
  deps: AgentNetworkProxyDeps,
  request: IncomingMessage,
  socket: Socket,
  head: Buffer
): Promise<void> {
  socket.on('error', () => socket.destroy())
  const { host, port } = splitHostPort(request.url ?? '', 443)
  if (!host || !validPort(port)) {
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
    return
  }
  const token = tokenFromProxyAuthorization(request.headers['proxy-authorization'])
  const result = await check(deps, token, host)
  if (!result.ok) {
    refuseRaw(socket, result, host)
    return
  }
  let upstream: Socket
  try {
    upstream = await dial(result.address, port)
  } catch {
    socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n')
    return
  }
  socket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
  if (head.length > 0) {
    upstream.write(head)
  }
  pipeBoth(socket, upstream)
}

async function onRequest(
  deps: AgentNetworkProxyDeps,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  if (request.url === AGENT_NETWORK_PROXY_HEALTH_PATH) {
    response.writeHead(200, { [AGENT_NETWORK_PROXY_HEALTH_HEADER]: '1' }).end()
    return
  }
  let url: URL
  try {
    url = new URL(request.url ?? '')
  } catch {
    response.writeHead(400).end()
    return
  }
  if (url.protocol !== 'http:') {
    response.writeHead(400).end()
    return
  }
  const host = url.hostname.replace(/^\[(.*)\]$/, '$1')
  const port = Number(url.port || 80)
  const token = tokenFromProxyAuthorization(request.headers['proxy-authorization'])
  const result = await check(deps, token, host)
  if (!result.ok) {
    if (result.status === 407) {
      response.writeHead(407, { 'Proxy-Authenticate': 'Basic realm="Forca"' }).end()
    } else {
      response
        .writeHead(403, {
          'x-proxy-error': errorHeader(result.reason),
          'Content-Type': 'text/plain'
        })
        .end(blockedText(host, result.reason))
    }
    return
  }
  const headers: Record<string, string | string[]> = {}
  for (const [key, value] of Object.entries(request.headers)) {
    if (value !== undefined && !HOP_HEADERS.has(key.toLowerCase())) {
      headers[key] = value
    }
  }
  const upstream = httpRequest(
    {
      host: result.address,
      port,
      method: request.method,
      path: `${url.pathname}${url.search}`,
      headers,
      setHost: false
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers)
      answer.pipe(response)
    }
  )
  upstream.on('error', () => {
    if (!response.headersSent) {
      response.writeHead(502)
    }
    response.end()
  })
  request.pipe(upstream)
}

/** The filter's server; the caller listens on 127.0.0.1. */
export function createAgentNetworkProxy(deps: AgentNetworkProxyDeps): Server {
  const http = createHttpServer((request, response) => {
    void onRequest(deps, request, response).catch(() => {
      if (!response.headersSent) {
        response.writeHead(502)
      }
      response.end()
    })
  })
  http.on('connect', (request: IncomingMessage, socket: Socket, head: Buffer) => {
    void onConnect(deps, request, socket, head).catch(() => socket.destroy())
  })
  http.on('clientError', (_error, socket) => socket.destroy())
  return createServer((socket) => {
    socket.on('error', () => socket.destroy())
    // No timeout on the first byte: other Forca processes hold an idle connection here to learn
    // the moment this process exits (agent-network-keeper.ts).
    socket.once('readable', () => {
      const first: Buffer | null = socket.read(1)
      if (!first) {
        socket.destroy()
        return
      }
      socket.unshift(first)
      if (first[0] === SOCKS_VERSION) {
        void onSocks(deps, socket).catch(() => socket.destroy())
      } else {
        http.emit('connection', socket)
      }
    })
  })
}
