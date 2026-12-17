import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Access tokens are short; the Mac refreshes them. Refresh tokens rotate on every use.
export const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000
export const REFRESH_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000
// The Mac retries a refresh whose answer it lost; the token it sent stays good this long.
export const REFRESH_ROTATION_GRACE_MS = 60 * 1000
// One owner, a few Macs and profiles: the oldest sign-ins go first past this.
const MAX_SESSIONS = 100

export type SessionRecord = {
  id: string
  cloudProfileId: string
  createdAt: number
  accessTokenHash: string
  accessExpiresAt: number
  refreshTokenHash: string
  refreshExpiresAt: number
  previousRefreshTokenHash?: string
  rotatedAt?: number
}

export type IssuedTokens = {
  session: SessionRecord
  accessToken: string
  refreshToken: string
}

type StoreFile = { version: 1; sessions: SessionRecord[] }

// Only hashes are kept, so a copy of the file cannot sign anyone in.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function newToken(prefix: string): string {
  return `${prefix}_${randomBytes(32).toString('base64url')}`
}

function isSessionRecord(value: unknown): value is SessionRecord {
  if (!value || typeof value !== 'object') {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.cloudProfileId === 'string' &&
    typeof record.accessTokenHash === 'string' &&
    typeof record.refreshTokenHash === 'string' &&
    typeof record.accessExpiresAt === 'number' &&
    typeof record.refreshExpiresAt === 'number'
  )
}

export class SessionStore {
  private sessions: SessionRecord[]
  private readonly file: string

  constructor(
    dataDir: string,
    private readonly now: () => number = Date.now
  ) {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 })
    this.file = join(dataDir, 'relay-auth-sessions.json')
    this.sessions = this.read()
    // Writing once at start makes an unwritable data folder stop the service now, not at first sign-in.
    this.save()
  }

  private read(): SessionRecord[] {
    let text: string
    try {
      text = readFileSync(this.file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return []
      }
      throw error
    }
    const parsed = JSON.parse(text) as Partial<StoreFile>
    return Array.isArray(parsed.sessions) ? parsed.sessions.filter(isSessionRecord) : []
  }

  private save(): void {
    const now = this.now()
    this.sessions = this.sessions
      .filter((session) => session.refreshExpiresAt > now)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_SESSIONS)
    const body: StoreFile = { version: 1, sessions: this.sessions }
    // Write then rename, so a crash never leaves half a file.
    const temp = `${this.file}.${process.pid}.tmp`
    writeFileSync(temp, JSON.stringify(body, null, 2), { mode: 0o600 })
    renameSync(temp, this.file)
  }

  create(cloudProfileId: string): IssuedTokens {
    const now = this.now()
    const accessToken = newToken('fra')
    const refreshToken = newToken('frr')
    const session: SessionRecord = {
      id: randomBytes(12).toString('base64url'),
      cloudProfileId,
      createdAt: now,
      accessTokenHash: hashToken(accessToken),
      accessExpiresAt: now + ACCESS_TOKEN_TTL_MS,
      refreshTokenHash: hashToken(refreshToken),
      refreshExpiresAt: now + REFRESH_TOKEN_TTL_MS
    }
    this.sessions.push(session)
    this.save()
    return { session, accessToken, refreshToken }
  }

  findByAccessToken(accessToken: string): SessionRecord | null {
    const hash = hashToken(accessToken)
    const now = this.now()
    return (
      this.sessions.find(
        (session) => session.accessTokenHash === hash && session.accessExpiresAt > now
      ) ?? null
    )
  }

  // A lost answer means the Mac sends the token it already used; within the grace it gets a fresh
  // pair again, and the pair from the lost answer stops working.
  rotate(refreshToken: string): IssuedTokens | null {
    const hash = hashToken(refreshToken)
    const now = this.now()
    const session = this.sessions.find(
      (candidate) =>
        candidate.refreshExpiresAt > now &&
        (candidate.refreshTokenHash === hash ||
          (candidate.previousRefreshTokenHash === hash &&
            candidate.rotatedAt !== undefined &&
            now - candidate.rotatedAt <= REFRESH_ROTATION_GRACE_MS))
    )
    if (!session) {
      return null
    }
    const accessToken = newToken('fra')
    const nextRefreshToken = newToken('frr')
    if (session.refreshTokenHash === hash) {
      session.previousRefreshTokenHash = hash
      session.rotatedAt = now
    }
    session.accessTokenHash = hashToken(accessToken)
    session.accessExpiresAt = now + ACCESS_TOKEN_TTL_MS
    session.refreshTokenHash = hashToken(nextRefreshToken)
    session.refreshExpiresAt = now + REFRESH_TOKEN_TTL_MS
    this.save()
    return { session, accessToken, refreshToken: nextRefreshToken }
  }

  revoke(sessionId: string): void {
    this.sessions = this.sessions.filter((session) => session.id !== sessionId)
    this.save()
  }
}
