import { createHash } from 'node:crypto'
import { HttpError } from './http.js'

// Orca sign-in with our relay (fleet/plans/forca-cloud.md, 2026-12-20): the Mac signs in with
// Orca, then sends Orca's access token here. We ask Orca who it belongs to with the same call the
// Mac makes (POST /v1/desktop/auth/capabilities, src/main/orca-profiles/cloud-auth/
// profile-cloud-client.ts) and accept it only for an email on ALLOWED_EMAILS.

const CACHE_MS = 60_000
const MAX_CACHED = 1000
const ORCA_TIMEOUT_MS = 10_000

export type OrcaProfile = {
  cloudProfileId: string
  userId: string
  email: string
  displayName: string | undefined
  linkedAt: number
}

/** Orca's verdict on one token: its profile, or null when Orca refused it. */
type Cached = { profile: OrcaProfile | null; until: number }

export type OrcaTokenCheck = (token: string) => Promise<OrcaProfile>

type Options = {
  orcaAuthUrl: string
  allowedEmails: readonly string[]
  now?: () => number
  fetchImpl?: typeof fetch
}

function text(record: Record<string, unknown>, field: string): string | undefined {
  const value = record[field]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readProfile(body: unknown, nowMs: number): OrcaProfile | null {
  const cloud = isRecord(body) ? body.cloud : null
  if (!isRecord(cloud)) {
    return null
  }
  const cloudProfileId = text(cloud, 'cloudProfileId')
  const userId = text(cloud, 'userId')
  const email = text(cloud, 'email')
  if (!cloudProfileId || !userId || !email) {
    return null
  }
  const linkedAt = cloud.linkedAt
  return {
    cloudProfileId,
    userId,
    email,
    displayName: text(cloud, 'displayName'),
    linkedAt: typeof linkedAt === 'number' && Number.isFinite(linkedAt) ? linkedAt : nowMs
  }
}

export function createOrcaTokenCheck(options: Options): OrcaTokenCheck {
  const now = options.now ?? Date.now
  const fetchImpl = options.fetchImpl ?? fetch
  const allowed = new Set(options.allowedEmails.map((email) => email.toLowerCase()))
  const cache = new Map<string, Cached>()

  const remember = (key: string, profile: OrcaProfile | null): void => {
    if (cache.size >= MAX_CACHED) {
      cache.clear()
    }
    cache.set(key, { profile, until: now() + CACHE_MS })
  }

  const askOrca = async (token: string): Promise<OrcaProfile | null> => {
    let response: Response
    try {
      response = await fetchImpl(`${options.orcaAuthUrl}/v1/desktop/auth/capabilities`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: '{}',
        redirect: 'error',
        signal: AbortSignal.timeout(ORCA_TIMEOUT_MS)
      })
    } catch {
      throw new HttpError(503, 'orca_unavailable')
    }
    if (response.status === 401 || response.status === 403) {
      return null
    }
    if (!response.ok) {
      throw new HttpError(503, 'orca_unavailable')
    }
    const profile = readProfile(await response.json().catch(() => null), now())
    if (!profile) {
      // Orca said yes but did not say who: we cannot check the email, so we cannot accept it.
      throw new HttpError(502, 'orca_profile_missing')
    }
    return profile
  }

  return async (token) => {
    // With no allowed emails, Orca tokens are off: refuse without asking Orca.
    if (allowed.size === 0) {
      throw new HttpError(401, 'invalid_access_token')
    }
    // Only a hash is kept, so the cache never holds a usable token.
    const key = createHash('sha256').update(token).digest('hex')
    const hit = cache.get(key)
    let profile: OrcaProfile | null
    if (hit && hit.until > now()) {
      profile = hit.profile
    } else {
      profile = await askOrca(token)
      remember(key, profile)
    }
    if (!profile) {
      throw new HttpError(401, 'invalid_access_token')
    }
    if (!allowed.has(profile.email.toLowerCase())) {
      throw new HttpError(403, 'email_not_allowed')
    }
    return profile
  }
}
