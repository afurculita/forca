import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { createApi } from './api.js'
import type { TokenCheck } from './auth.js'
import type { ArtifactsConfig } from './config.js'
import { HttpError, sendError, sendJson } from './http.js'
import { sendHtmlArtifact, sendMarkdownArtifact, sendNotFoundPage } from './public-page.js'
import { RateLimit } from './rate-limit.js'
import type { ArtifactStore } from './store.js'

type AppDeps = {
  config: ArtifactsConfig
  store: ArtifactStore
  checkToken: TokenCheck
  now?: () => number
}

const PUBLIC_PATH = /^\/a\/([A-Za-z0-9_-]{1,64})\/?$/

export function createArtifactsHandler(deps: AppDeps) {
  const { config, store } = deps
  const now = deps.now ?? Date.now
  const api = createApi({
    store,
    checkToken: deps.checkToken,
    publicUrl: config.publicUrl,
    writes: new RateLimit(config.writesPerHour, 'Too many artifact shares and changes', now),
    reads: new RateLimit(config.readsPerHour, 'Too many artifact list requests', now)
  })

  const showArtifact = async (res: ServerResponse, slug: string): Promise<void> => {
    const item = store.get(slug)
    if (!item || Date.parse(item.expiresAt) <= now()) {
      sendNotFoundPage(res)
      return
    }
    const content = await store.readContent(slug).catch(() => null)
    if (content === null) {
      sendNotFoundPage(res)
      return
    }
    if (item.sourceContentType === 'text/html') {
      sendHtmlArtifact(res, content)
      return
    }
    sendMarkdownArtifact(res, item.title || item.originalFileName || 'Shared file', content)
  }

  const route = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://artifacts.invalid')
    const method = req.method ?? 'GET'
    const path = url.pathname
    if (path === '/v1/artifacts' || path.startsWith('/v1/artifacts/')) {
      return await api(req, res, url)
    }
    if (method !== 'GET' && method !== 'HEAD') {
      throw new HttpError(404, 'not_found')
    }
    if (path === '/health') {
      sendJson(res, 200, { ok: true })
      return
    }
    if (path === '/robots.txt') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('User-agent: *\nDisallow: /\n')
      return
    }
    const match = PUBLIC_PATH.exec(path)
    if (match?.[1]) {
      return await showArtifact(res, match[1])
    }
    sendNotFoundPage(res)
  }

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      await route(req, res)
    } catch (error) {
      if (res.headersSent) {
        res.destroy()
        return
      }
      if (error instanceof HttpError) {
        sendError(res, error)
        return
      }
      console.error('artifacts request failed', error)
      sendJson(res, 500, { code: 'internal_error' })
    }
  }
}

export function createArtifactsServer(deps: AppDeps): Server {
  const handler = createArtifactsHandler(deps)
  return createServer((req, res) => {
    void handler(req, res)
  })
}
