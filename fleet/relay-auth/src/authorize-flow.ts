import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

// What the Mac puts on the authorize URL (src/main/orca-profiles/cloud-auth/profile-cloud-pkce.ts).
export type AuthorizeRequest = {
  clientId: string
  redirectUri: string
  scope: string
  nonce: string
  state: string
  codeChallenge: string
  localProfileId: string
}

type PendingRequest = AuthorizeRequest & { expiresAt: number }
type IssuedCode = AuthorizeRequest & { expiresAt: number }

export type CodeExchange = {
  code: string
  codeVerifier: string
  nonce: string
  redirectUri: string
  state: string
  localProfileId: string
}

const PENDING_TTL_MS = 10 * 60 * 1000
const CODE_TTL_MS = 60 * 1000
const MAX_PENDING = 50
const PASSWORD_FAILURE_LIMIT = 5
const PASSWORD_LOCKOUT_MS = 10 * 60 * 1000

// The Mac listens only on loopback; any other redirect would hand the code to someone else.
const LOOPBACK_CALLBACK = /^http:\/\/127\.0\.0\.1:([0-9]{1,5})\/auth\/callback$/
const PKCE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/
const PKCE_VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/

export type AuthorizeParseResult =
  | { ok: true; request: AuthorizeRequest }
  | { ok: false; reason: string }

function textParam(params: URLSearchParams, name: string, max = 512): string | null {
  const value = params.get(name)
  return value && value.length <= max ? value : null
}

export function parseAuthorizeRequest(
  params: URLSearchParams,
  expectedClientId: string
): AuthorizeParseResult {
  const clientId = textParam(params, 'client_id')
  if (clientId !== expectedClientId) {
    return { ok: false, reason: 'Unknown client.' }
  }
  if (params.get('response_type') !== 'code') {
    return { ok: false, reason: 'Unsupported response type.' }
  }
  const redirectUri = textParam(params, 'redirect_uri')
  const port = redirectUri ? LOOPBACK_CALLBACK.exec(redirectUri)?.[1] : undefined
  if (!redirectUri || !port || Number(port) < 1 || Number(port) > 65535) {
    return { ok: false, reason: 'The return address must be this Mac’s loopback callback.' }
  }
  if (params.get('code_challenge_method') !== 'S256') {
    return { ok: false, reason: 'Only S256 PKCE is supported.' }
  }
  const codeChallenge = textParam(params, 'code_challenge')
  if (!codeChallenge || !PKCE_CHALLENGE.test(codeChallenge)) {
    return { ok: false, reason: 'Missing or malformed code challenge.' }
  }
  const state = textParam(params, 'state')
  const nonce = textParam(params, 'nonce')
  const localProfileId = textParam(params, 'local_profile_id', 256)
  if (!state || !nonce || !localProfileId) {
    return { ok: false, reason: 'Missing state, nonce or local profile.' }
  }
  return {
    ok: true,
    request: {
      clientId,
      redirectUri,
      scope: textParam(params, 'scope') ?? '',
      nonce,
      state,
      codeChallenge,
      localProfileId
    }
  }
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

function sameSecret(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b))
}

export function callbackUrl(redirectUri: string, params: Record<string, string>): string {
  const url = new URL(redirectUri)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  return url.toString()
}

export class AuthorizeFlow {
  private readonly pending = new Map<string, PendingRequest>()
  private readonly codes = new Map<string, IssuedCode>()
  private passwordFailures: number[] = []

  constructor(
    private readonly ownerPassword: string | undefined,
    private readonly now: () => number = Date.now
  ) {}

  get asksPassword(): boolean {
    return this.ownerPassword !== undefined
  }

  private sweep(): void {
    const now = this.now()
    for (const [id, entry] of this.pending) {
      if (entry.expiresAt <= now) {
        this.pending.delete(id)
      }
    }
    for (const [code, entry] of this.codes) {
      if (entry.expiresAt <= now) {
        this.codes.delete(code)
      }
    }
  }

  // The page's form carries only this id, so another site cannot post an approval of its own.
  begin(request: AuthorizeRequest): string {
    this.sweep()
    if (this.pending.size >= MAX_PENDING) {
      const oldest = this.pending.keys().next().value
      if (oldest !== undefined) {
        this.pending.delete(oldest)
      }
    }
    const id = randomBytes(24).toString('base64url')
    this.pending.set(id, { ...request, expiresAt: this.now() + PENDING_TTL_MS })
    return id
  }

  take(requestId: string): AuthorizeRequest | null {
    this.sweep()
    const entry = this.pending.get(requestId)
    if (!entry) {
      return null
    }
    this.pending.delete(requestId)
    const { expiresAt: _expiresAt, ...request } = entry
    return request
  }

  peek(requestId: string): AuthorizeRequest | null {
    this.sweep()
    return this.pending.get(requestId) ?? null
  }

  lockedOut(): boolean {
    const now = this.now()
    this.passwordFailures = this.passwordFailures.filter((at) => now - at < PASSWORD_LOCKOUT_MS)
    return this.passwordFailures.length >= PASSWORD_FAILURE_LIMIT
  }

  checkPassword(candidate: string): boolean {
    if (this.ownerPassword === undefined) {
      return true
    }
    if (this.lockedOut()) {
      return false
    }
    if (sameSecret(candidate, this.ownerPassword)) {
      return true
    }
    this.passwordFailures.push(this.now())
    return false
  }

  issueCode(request: AuthorizeRequest): string {
    const code = randomBytes(32).toString('base64url')
    this.codes.set(code, { ...request, expiresAt: this.now() + CODE_TTL_MS })
    return code
  }

  // One use only; every field the Mac echoes back must match what the page approved.
  redeem(exchange: CodeExchange): AuthorizeRequest | null {
    this.sweep()
    const entry = this.codes.get(exchange.code)
    if (!entry) {
      return null
    }
    this.codes.delete(exchange.code)
    if (!PKCE_VERIFIER.test(exchange.codeVerifier)) {
      return null
    }
    const challenge = createHash('sha256').update(exchange.codeVerifier).digest('base64url')
    if (
      challenge !== entry.codeChallenge ||
      exchange.redirectUri !== entry.redirectUri ||
      exchange.nonce !== entry.nonce ||
      exchange.state !== entry.state ||
      exchange.localProfileId !== entry.localProfileId
    ) {
      return null
    }
    const { expiresAt: _expiresAt, ...request } = entry
    return request
  }
}
