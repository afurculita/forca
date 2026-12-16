import http from 'node:http'
import https from 'node:https'
import { mkdtemp, rm } from 'node:fs/promises'
import type { Server } from 'node:net'
import { tmpdir } from 'node:os'
import { TLSSocket } from 'node:tls'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadOrCreateStableHostCertificate } from './stable-host-cert-store'
import { createStableHostServer, rewriteLocation } from './stable-host-proxy'

vi.mock('../../../i18n/main-i18n', () => ({
  translateMain: (_key: string, fallback: string) => fallback
}))

const servers: Server[] = []
let dir = ''

function listen(server: Server): Promise<number> {
  servers.push(server)
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve(typeof address === 'object' && address ? address.port : 0)
    })
  })
}

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.close()
  }
  await rm(dir, { recursive: true, force: true })
})

describe('stable host proxy over https', () => {
  it('answers with our certificate and tells the server the page is https', async () => {
    dir = await mkdtemp(join(tmpdir(), 'forca-https-proxy-'))
    const tls = await loadOrCreateStableHostCertificate(join(dir, 'tls'))
    const target = http.createServer((request, response) => {
      response.end(String(request.headers['x-forwarded-proto']))
    })
    const targetPort = await listen(target)
    const proxyPort = await listen(
      createStableHostServer(
        {
          resolve: async () => ({
            worktreeId: 'r::/a',
            worktreeName: 'feat',
            port: targetPort,
            connectHost: '127.0.0.1',
            protocol: 'http'
          }),
          onConnectFailed: () => {}
        },
        tls
      )
    )
    const answer = await new Promise<{ body: string; fingerprint: string }>((resolve, reject) => {
      https
        .get(
          {
            host: '127.0.0.1',
            port: proxyPort,
            headers: { host: `feat.app.forca.localhost:${proxyPort}` },
            servername: 'feat.app.forca.localhost',
            // Node trusts it only because the test hands it our certificate; the name check is
            // Forca's verify-proc's job in the browser, so it is skipped here.
            ca: tls.cert,
            checkServerIdentity: () => undefined
          },
          (response) => {
            const socket = response.socket
            const fingerprint =
              socket instanceof TLSSocket ? socket.getPeerCertificate().fingerprint256 : ''
            let body = ''
            response.setEncoding('utf8')
            response.on('data', (chunk: string) => (body += chunk))
            response.on('end', () => resolve({ body, fingerprint }))
          }
        )
        .on('error', reject)
    })
    expect(answer.body).toBe('https')
    expect(answer.fingerprint).toBe(tls.fingerprint256)
  })

  it('sends redirects back to the https stable name', () => {
    expect(
      rewriteLocation('http://localhost:5173/x', { port: 5173 }, 'a.b.forca.localhost:1', 'https')
    ).toBe('https://a.b.forca.localhost:1/x')
  })
})
