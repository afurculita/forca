import { createHash } from 'node:crypto'
import { HttpError } from './http.js'

// Who a sign-in token belongs to, asked of relay-auth (POST /v1/desktop/auth/capabilities, the
// same call the Mac makes). The owner of an artifact is the cloud profile id it answers with.

const CACHE_MS = 60_000
const MAX_CACHED = 1000
const AUTH_TIMEOUT_MS = 10_000

type Cached = { ownerId: string; until: number }

export type TokenCheck = (token: string) => Promise<string | null>

export function createTokenCheck(
  authUrl: string,
  now: () => number = Date.now,
  fetchImpl: typeof fetch = fetch
): TokenCheck {
  const cache = new Map<string, Cached>()

  const remember = (key: string, ownerId: string): void => {
    if (cache.size >= MAX_CACHED) {
      const time = now()
      for (const [k, v] of cache) {
        if (v.until <= time) {
          cache.delete(k)
        }
      }
      if (cache.size >= MAX_CACHED) {
        cache.clear()
      }
    }
    cache.set(key, { ownerId, until: now() + CACHE_MS })
  }

  return async (token) => {
    // Only a hash is kept, so the cache never holds a usable token.
    const key = createHash('sha256').update(token).digest('hex')
    const hit = cache.get(key)
    if (hit && hit.until > now()) {
      return hit.ownerId
    }
    let response: Response
    try {
      response = await fetchImpl(`${authUrl}/v1/desktop/auth/capabilities`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: '{}',
        redirect: 'error',
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS)
      })
    } catch {
      throw new HttpError(503, 'auth_unavailable')
    }
    if (response.status === 401 || response.status === 403) {
      cache.delete(key)
      return null
    }
    if (!response.ok) {
      throw new HttpError(503, 'auth_unavailable')
    }
    const body: unknown = await response.json().catch(() => null)
    const cloud = body && typeof body === 'object' && 'cloud' in body ? body.cloud : null
    const ownerId =
      cloud && typeof cloud === 'object' && 'cloudProfileId' in cloud ? cloud.cloudProfileId : null
    if (typeof ownerId !== 'string' || !ownerId) {
      throw new HttpError(503, 'auth_unavailable')
    }
    remember(key, ownerId)
    return ownerId
  }
}
