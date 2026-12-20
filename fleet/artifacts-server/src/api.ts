import type { IncomingMessage, ServerResponse } from 'node:http'
import type { TokenCheck } from './auth.js'
import { HttpError, readBearerToken, readHeader, readJson, sendJson } from './http.js'
import type { RateLimit } from './rate-limit.js'
import {
  type ArtifactStore,
  type StoredArtifact,
  type WriteBody,
  bodyHash,
  hashText,
  sameHash
} from './store.js'

// The API the Mac calls (src/main/artifacts/artifact-cloud-request.ts), under /v1/artifacts.

// ARTIFACT_MAX_CONTENT_BYTES in src/shared/artifacts/artifacts.ts.
const MAX_CONTENT_BYTES = 10 * 1024 * 1024
const PAGE_SIZE = 50
const MAX_PAGE_SIZE = 100

export type ApiDeps = {
  store: ArtifactStore
  checkToken: TokenCheck
  writes: RateLimit
  reads: RateLimit
  publicUrl: string
}

function readWriteBody(body: Record<string, unknown>): WriteBody {
  const { content, contentType, fileName, title } = body
  if (typeof content !== 'string') {
    throw new HttpError(400, 'invalid_content')
  }
  if (Buffer.byteLength(content, 'utf8') > MAX_CONTENT_BYTES) {
    throw new HttpError(413, 'artifact_too_large')
  }
  if (contentType !== 'text/html' && contentType !== 'text/markdown') {
    throw new HttpError(400, 'invalid_content_type')
  }
  if (typeof fileName !== 'string' || !fileName.trim() || fileName.length > 255) {
    throw new HttpError(400, 'invalid_file_name')
  }
  if (title !== undefined && title !== null && (typeof title !== 'string' || title.length > 300)) {
    throw new HttpError(400, 'invalid_title')
  }
  return {
    content,
    contentType,
    fileName,
    title: typeof title === 'string' && title ? title : null
  }
}

function readCursor(value: string | null): [string, string] | null {
  if (!value) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === 'string' &&
      typeof parsed[1] === 'string'
    ) {
      return [parsed[0], parsed[1]]
    }
  } catch {
    // Falls through to the 400 below.
  }
  throw new HttpError(400, 'invalid_cursor')
}

function writeCursor(item: StoredArtifact): string {
  return Buffer.from(JSON.stringify([item.createdAt, item.slug])).toString('base64url')
}

export function createApi(deps: ApiDeps) {
  const { store, checkToken, writes, reads, publicUrl } = deps

  const listItem = (item: StoredArtifact) => ({
    artifact: {
      version: 1 as const,
      slug: item.slug,
      title: item.title,
      originalFileName: item.originalFileName,
      sourceContentType: item.sourceContentType,
      renderedContentType: 'text/html' as const,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      expiresAt: item.expiresAt,
      byteSize: item.byteSize,
      deletedAt: null
    },
    shareUrl: `${publicUrl}/a/${item.slug}`
  })

  const requireOwner = async (req: IncomingMessage): Promise<string> => {
    const token = readBearerToken(req)
    const ownerId = token ? await checkToken(token) : null
    if (!ownerId) {
      throw new HttpError(401, 'invalid_access_token')
    }
    return ownerId
  }

  // Someone else's artifact answers exactly like a missing one.
  const ownedArtifact = (slug: string, ownerId: string): StoredArtifact => {
    const item = store.get(slug)
    if (!item || item.ownerId !== ownerId) {
      throw new HttpError(404, 'artifact_not_found')
    }
    return item
  }

  const checkEditToken = (req: IncomingMessage, item: StoredArtifact, required: boolean): void => {
    const editToken = readHeader(req, 'x-orca-edit-token')
    if (!editToken) {
      if (required) {
        throw new HttpError(403, 'edit_token_required')
      }
      return
    }
    if (!sameHash(hashText(editToken), item.editTokenHash)) {
      throw new HttpError(403, 'invalid_edit_token')
    }
  }

  const list = (res: ServerResponse, ownerId: string, url: URL): void => {
    const cursor = readCursor(url.searchParams.get('cursor'))
    const asked = Number(url.searchParams.get('limit') ?? PAGE_SIZE)
    const size = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_PAGE_SIZE) : PAGE_SIZE
    const all = store.listFor(ownerId)
    const start = cursor
      ? all.findIndex(
          (item) =>
            item.createdAt < cursor[0] || (item.createdAt === cursor[0] && item.slug < cursor[1])
        )
      : 0
    const page = start < 0 ? [] : all.slice(start, start + size)
    const last = page.at(-1)
    const more = start >= 0 && start + size < all.length
    sendJson(res, 200, {
      artifacts: page.map(listItem),
      ...(more && last ? { nextCursor: writeCursor(last) } : {})
    })
  }

  const create = async (req: IncomingMessage, res: ServerResponse, ownerId: string) => {
    const body = readWriteBody(await readJson(req))
    const key = readHeader(req, 'idempotency-key')
    if (key && key.length > 200) {
      throw new HttpError(400, 'invalid_idempotency_key')
    }
    if (key) {
      const earlier = store.findCreate(ownerId, key)
      if (earlier?.create) {
        if (earlier.create.bodyHash !== bodyHash(body)) {
          throw new HttpError(422, 'idempotency_key_reused')
        }
        sendJson(res, 200, { ...listItem(earlier), editToken: earlier.create.editToken })
        return
      }
    }
    // A replayed key is not a new write, so only a real create counts against the limit.
    writes.take(ownerId)
    const { item, editToken } = await store.create(ownerId, body, key)
    sendJson(res, 201, { ...listItem(item), editToken })
  }

  const update = async (
    req: IncomingMessage,
    res: ServerResponse,
    ownerId: string,
    slug: string
  ) => {
    writes.take(ownerId)
    const item = ownedArtifact(slug, ownerId)
    checkEditToken(req, item, true)
    const body = readWriteBody(await readJson(req))
    sendJson(res, 200, listItem(await store.update(item, body)))
  }

  const remove = async (
    req: IncomingMessage,
    res: ServerResponse,
    ownerId: string,
    slug: string
  ) => {
    writes.take(ownerId)
    const item = ownedArtifact(slug, ownerId)
    // The owner may delete from the list without it; when sent, it must match.
    checkEditToken(req, item, false)
    await store.remove(item.slug)
    res.writeHead(204, { 'cache-control': 'no-store' })
    res.end()
  }

  /** Handles /v1/artifacts and /v1/artifacts/<slug>. */
  return async (req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> => {
    const method = req.method ?? 'GET'
    const rest = url.pathname.slice('/v1/artifacts'.length)
    const ownerId = await requireOwner(req)
    if (rest === '' || rest === '/') {
      if (method === 'GET') {
        reads.take(ownerId)
        return list(res, ownerId, url)
      }
      if (method === 'POST') {
        return await create(req, res, ownerId)
      }
      throw new HttpError(405, 'method_not_allowed')
    }
    // Slugs are base64url, so there is nothing to decode; anything else names no artifact.
    const slug = rest.slice(1)
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(slug)) {
      throw new HttpError(404, 'artifact_not_found')
    }
    switch (method) {
      case 'GET':
        reads.take(ownerId)
        sendJson(res, 200, listItem(ownedArtifact(slug, ownerId)))
        return
      case 'PUT':
        return await update(req, res, ownerId, slug)
      case 'DELETE':
        return await remove(req, res, ownerId, slug)
      default:
        throw new HttpError(405, 'method_not_allowed')
    }
  }
}
