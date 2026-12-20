import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import {
  AuthorizeFlow,
  callbackUrl,
  parseAuthorizeRequest,
  type CodeExchange
} from './authorize-flow.js'
import { AUTHORIZE_PATH, renderAuthorizePage, renderMessagePage } from './authorize-page.js'
import type { RelayAuthConfig } from './config.js'
import { createOrcaTokenCheck, type OrcaProfile, type OrcaTokenCheck } from './orca-token.js'
import {
  decodeCanonicalBase64,
  readRelayTokenRequest,
  relayHostIdFor,
  signRelayToken
} from './relay-token.js'
import type { IssuedTokens, SessionRecord, SessionStore } from './session-store.js'
import type { SigningKey } from './signing-key.js'
import {
  HttpError,
  readBearerToken,
  readBody,
  readJson,
  redirect,
  sendHtml,
  sendJson,
  stringField
} from './http.js'

type AppDeps = {
  config: RelayAuthConfig
  key: SigningKey
  store: SessionStore
  now?: () => number
  /** Tests pass their own; by default built from ORCA_AUTH_URL and ALLOWED_EMAILS. */
  orcaTokenCheck?: OrcaTokenCheck | null
}

// The profile the Mac and the Artifacts server read, the same shape for both kinds of caller.
type CloudSummary = OrcaProfile

// Who is calling: one of our own sessions, or an Orca account on the allowed list.
type Caller = { subject: string; cloud: CloudSummary }

// Our own tokens start with these (session-store.ts); they are never sent to Orca.
const OWN_TOKEN_PREFIXES = ['fra_', 'frr_']

export function createRelayAuthHandler(deps: AppDeps) {
  const { config, key, store } = deps
  const now = deps.now ?? Date.now
  const flow = new AuthorizeFlow(config.ownerPassword, now)
  const orcaTokenCheck =
    deps.orcaTokenCheck !== undefined
      ? deps.orcaTokenCheck
      : config.orcaAuthUrl
        ? createOrcaTokenCheck({
            orcaAuthUrl: config.orcaAuthUrl,
            allowedEmails: config.allowedEmails,
            now
          })
        : null

  // One cloud profile per local Forca profile, the same id every time it signs in again.
  const cloudProfileIdFor = (localProfileId: string): string =>
    `prof_${createHash('sha256')
      .update(`${config.ownerId}\0${localProfileId}`)
      .digest('base64url')
      .slice(0, 22)}`

  const cloudSummary = (session: SessionRecord): CloudSummary => ({
    cloudProfileId: session.cloudProfileId,
    userId: config.ownerId,
    email: config.ownerEmail,
    displayName: config.ownerName,
    linkedAt: session.createdAt
  })

  // The Mac keeps Relay on only while a fresh capabilities answer says relay.use is true.
  const capabilities = () => ({ flags: { 'relay.use': true }, refreshedAt: now() })

  const sessionReply = (issued: IssuedTokens) => ({
    accessToken: issued.accessToken,
    refreshToken: issued.refreshToken,
    expiresAt: issued.session.accessExpiresAt,
    cloud: cloudSummary(issued.session),
    organizations: [],
    capabilities: capabilities()
  })

  const requireSession = (req: IncomingMessage): SessionRecord => {
    const token = readBearerToken(req)
    const session = token ? store.findByAccessToken(token) : null
    if (!session) {
      throw new HttpError(401, 'invalid_access_token')
    }
    return session
  }

  // Routes that also take an Orca access token: relay-token and capabilities.
  const requireCaller = async (req: IncomingMessage): Promise<Caller> => {
    const token = readBearerToken(req)
    const session = token ? store.findByAccessToken(token) : null
    if (session) {
      return { subject: config.ownerId, cloud: cloudSummary(session) }
    }
    if (
      !token ||
      !orcaTokenCheck ||
      OWN_TOKEN_PREFIXES.some((prefix) => token.startsWith(prefix))
    ) {
      throw new HttpError(401, 'invalid_access_token')
    }
    const profile = await orcaTokenCheck(token)
    return { subject: profile.userId, cloud: profile }
  }

  const showAuthorize = (res: ServerResponse, url: URL): void => {
    const parsed = parseAuthorizeRequest(url.searchParams, config.clientId)
    if (!parsed.ok) {
      sendHtml(res, 400, renderMessagePage('Sign-in request refused', parsed.reason))
      return
    }
    const requestId = flow.begin(parsed.request)
    sendHtml(
      res,
      200,
      renderAuthorizePage({
        requestId,
        ownerName: config.ownerName,
        asksPassword: flow.asksPassword
      })
    )
  }

  const answerAuthorize = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const form = new URLSearchParams(await readBody(req))
    const requestId = form.get('request') ?? ''
    const pending = flow.peek(requestId)
    if (!pending) {
      sendHtml(
        res,
        400,
        renderMessagePage('Sign-in expired', 'Go back to Forca and start the sign-in again.')
      )
      return
    }
    if (form.get('decision') !== 'approve') {
      flow.take(requestId)
      redirect(
        res,
        callbackUrl(pending.redirectUri, { error: 'access_denied', state: pending.state })
      )
      return
    }
    if (!flow.checkPassword(form.get('password') ?? '')) {
      const error = flow.lockedOut()
        ? 'Too many wrong passwords. Wait ten minutes and try again.'
        : 'Wrong password.'
      sendHtml(
        res,
        401,
        renderAuthorizePage({
          requestId,
          ownerName: config.ownerName,
          asksPassword: true,
          error
        })
      )
      return
    }
    const approved = flow.take(requestId)
    if (!approved) {
      throw new HttpError(400, 'request_expired')
    }
    const code = flow.issueCode(approved)
    redirect(res, callbackUrl(approved.redirectUri, { code, state: approved.state }))
  }

  const exchangeCode = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const body = await readJson(req)
    const exchange: CodeExchange = {
      code: stringField(body, 'code'),
      codeVerifier: stringField(body, 'codeVerifier'),
      nonce: stringField(body, 'nonce'),
      redirectUri: stringField(body, 'redirectUri'),
      state: stringField(body, 'state'),
      localProfileId: stringField(body, 'localProfileId')
    }
    const approved = flow.redeem(exchange)
    if (!approved) {
      throw new HttpError(400, 'invalid_grant')
    }
    sendJson(res, 200, sessionReply(store.create(cloudProfileIdFor(approved.localProfileId))))
  }

  const refresh = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const body = await readJson(req)
    const token = body.refreshToken
    const issued = typeof token === 'string' && token ? store.rotate(token) : null
    // This exact code is what tells the Mac the sign-in is gone (profile-cloud-session-refresh.ts).
    if (!issued) {
      throw new HttpError(401, 'invalid_refresh_token')
    }
    sendJson(res, 200, sessionReply(issued))
  }

  const relayToken = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const caller = await requireCaller(req)
    const request = readRelayTokenRequest(await readJson(req))
    if (!request) {
      throw new HttpError(400, 'invalid_relay_token_request')
    }
    const publicKey = decodeCanonicalBase64(request.hostPublicKeyB64, 32)
    if (!publicKey) {
      throw new HttpError(400, 'invalid_host_public_key')
    }
    if (relayHostIdFor(publicKey) !== request.relayHostId) {
      throw new HttpError(403, 'relay_host_id_mismatch')
    }
    const signed = await signRelayToken({
      key,
      issuer: config.issuer,
      subject: caller.subject,
      profileId: caller.cloud.cloudProfileId,
      relayHostId: request.relayHostId,
      nowMs: now()
    })
    sendJson(res, 200, { relayToken: signed.relayToken, expiresAt: signed.expiresAt })
  }

  const route = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://relay-auth.invalid')
    const method = req.method ?? 'GET'
    const path = url.pathname
    if (method === 'GET' && path === '/health') {
      sendJson(res, 200, { ok: true })
      return
    }
    if (method === 'GET' && path === '/.well-known/jwks.json') {
      sendJson(res, 200, { keys: [key.publicJwk] }, 300)
      return
    }
    if (path === AUTHORIZE_PATH) {
      if (method === 'GET') {
        return showAuthorize(res, url)
      }
      if (method === 'POST') {
        return await answerAuthorize(req, res)
      }
      throw new HttpError(405, 'method_not_allowed')
    }
    if (method !== 'POST') {
      throw new HttpError(404, 'not_found')
    }
    switch (path) {
      case '/v1/desktop/auth/session':
        return await exchangeCode(req, res)
      case '/v1/desktop/auth/refresh':
        return await refresh(req, res)
      case '/v1/desktop/auth/relay-token':
        return await relayToken(req, res)
      case '/v1/desktop/auth/capabilities': {
        const caller = await requireCaller(req)
        sendJson(res, 200, {
          cloud: caller.cloud,
          organizations: [],
          capabilities: capabilities()
        })
        return
      }
      case '/v1/desktop/auth/profile': {
        // One owner, one cloud profile per sign-in: "create a profile" hands back the session as is.
        const session = requireSession(req)
        const body = await readJson(req)
        const issued =
          typeof body.refreshToken === 'string' ? store.rotate(body.refreshToken) : null
        if (!issued || issued.session.id !== session.id) {
          throw new HttpError(401, 'invalid_refresh_token')
        }
        sendJson(res, 200, sessionReply(issued))
        return
      }
      case '/v1/desktop/auth/org':
        requireSession(req)
        // There are no organizations; the Mac never offers a switch with an empty list.
        throw new HttpError(404, 'org_not_found')
      case '/v1/desktop/auth/logout': {
        const session = requireSession(req)
        store.revoke(session.id)
        sendJson(res, 200, { ok: true })
        return
      }
      default:
        throw new HttpError(404, 'not_found')
    }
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
        sendJson(res, error.status, { error: error.code })
        return
      }
      console.error('relay-auth request failed', error)
      sendJson(res, 500, { error: 'internal_error' })
    }
  }
}

export function createRelayAuthServer(deps: AppDeps): Server {
  const handler = createRelayAuthHandler(deps)
  return createServer((req, res) => {
    void handler(req, res)
  })
}
