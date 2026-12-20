// End-to-end checks against the real service and a real relay-auth. The Mac side is the Mac's own
// code (src/main/artifacts/...), imported as it is, so a drift in the API breaks these tests.
import { generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createArtifactsHandler } from '../src/app.js'
import { createTokenCheck } from '../src/auth.js'
import { loadConfig } from '../src/config.js'
import { HTML_ARTIFACT_CSP } from '../src/public-page.js'
import { ArtifactStore } from '../src/store.js'
import { createRelayAuthServer } from '../../relay-auth/src/app.js'
import { loadConfig as loadRelayAuthConfig } from '../../relay-auth/src/config.js'
import { SessionStore } from '../../relay-auth/src/session-store.js'
import { loadSigningKey } from '../../relay-auth/src/signing-key.js'
import { getOrcaCloudAuthConfig } from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-auth-config'
import { beginOrcaCloudPkceFlow } from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-pkce'
import { exchangeOrcaCloudAuthCode } from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-client'
import { ArtifactCloudService } from '../../../src/main/artifacts/artifact-cloud-service'
import { artifactRequest } from '../../../src/main/artifacts/artifact-cloud-request'
import type {
  ArtifactCloudOperation,
  ArtifactListItem,
  ArtifactListPage,
  ArtifactWriteRequest
} from '../../../src/shared/artifacts/artifacts'

type Running = { baseUrl: string; close: () => Promise<void> }

async function listen(server: Server, cleanup: () => void): Promise<Running> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('server has no port')
  }
  const { port } = address
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
      cleanup()
    }
  }
}

async function startRelayAuth(): Promise<Running> {
  const dataDir = mkdtempSync(join(tmpdir(), 'artifacts-relay-auth-'))
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const config = loadRelayAuthConfig({
    SIGNING_KEY: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(),
    ISSUER: 'https://auth.forca.test',
    DATA_DIR: dataDir,
    CLIENT_ID: 'forca-desktop'
  })
  const key = await loadSigningKey(config.signingKey)
  const server = createRelayAuthServer({ config, key, store: new SessionStore(dataDir) })
  return listen(server, () => rmSync(dataDir, { recursive: true, force: true }))
}

// The public links point back at this same server, so the port is known before the config.
async function startArtifacts(authUrl: string, env: Record<string, string> = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'artifacts-server-'))
  let handler: (req: IncomingMessage, res: ServerResponse) => Promise<void> = async () => {}
  const server = createServer((req, res) => {
    void handler(req, res)
  })
  const running = await listen(server, () => rmSync(dataDir, { recursive: true, force: true }))
  const config = loadConfig({
    DATA_DIR: dataDir,
    AUTH_URL: authUrl,
    PUBLIC_URL: running.baseUrl,
    ...env
  })
  const store = new ArtifactStore(dataDir, config.retentionDays * 24 * 60 * 60 * 1000)
  handler = createArtifactsHandler({ config, store, checkToken: createTokenCheck(authUrl) })
  return { ...running, dataDir }
}

// Stands in for the browser: loads the sign-in page, approves, follows the redirect to the Mac.
async function approveInBrowser(authorizeUrl: string): Promise<{ landed: Promise<Response> }> {
  const html = await (await fetch(authorizeUrl)).text()
  const requestId = /name="request" value="([^"]+)"/.exec(html)?.[1]
  if (!requestId) {
    throw new Error('no sign-in form')
  }
  const answer = await fetch(new URL('/v1/desktop/auth/authorize', authorizeUrl), {
    method: 'POST',
    body: new URLSearchParams({ request: requestId, decision: 'approve' }),
    redirect: 'manual'
  })
  // The Mac holds this tab open until the code exchange finishes, so do not wait on it here.
  return { landed: fetch(answer.headers.get('location') ?? '') }
}

async function signIn(authUrl: string, localProfileId: string): Promise<string> {
  const result = getOrcaCloudAuthConfig(
    { ORCA_CLOUD_API_URL: authUrl, ORCA_CLOUD_CLIENT_ID: 'forca-desktop' },
    false,
    false
  )
  if (!result.configured) {
    throw new Error(result.setupMessage)
  }
  let browser: Promise<{ landed: Promise<Response> }> | undefined
  const returned = await beginOrcaCloudPkceFlow(result.config, localProfileId, {
    openBrowser: async (url) => {
      browser = approveInBrowser(url)
    }
  })
  const session = await exchangeOrcaCloudAuthCode(result.config, { ...returned, localProfileId })
  returned.respond({ status: 'connected' })
  await (
    await browser
  )?.landed
  return session.accessToken
}

function ok<T>(operation: ArtifactCloudOperation<T>): T {
  if (operation.status !== 'ok') {
    throw new Error(`artifact operation ended ${operation.status}`)
  }
  return operation.value
}

describe('artifacts-server', () => {
  let auth: Running
  let artifacts: Running & { dataDir: string }
  let token: string
  let otherToken: string
  let userData = ''
  let service: ArtifactCloudService

  const request = (sourceKey: string, extra: Partial<ArtifactWriteRequest> = {}) => ({
    sourceKey,
    content: '<!doctype html><h1>Hello</h1><script>document.title = "ran"</script>',
    contentType: 'text/html' as const,
    fileName: 'hello.html',
    title: 'Hello page',
    apiUrl: artifacts.baseUrl,
    authToken: token,
    ...extra
  })

  beforeAll(async () => {
    auth = await startRelayAuth()
    artifacts = await startArtifacts(auth.baseUrl)
    token = await signIn(auth.baseUrl, 'local-profile-a')
    otherToken = await signIn(auth.baseUrl, 'local-profile-b')
    userData = mkdtempSync(join(tmpdir(), 'artifacts-mac-'))
    service = new ArtifactCloudService(userData, () => true)
  })
  afterAll(async () => {
    await artifacts?.close()
    await auth?.close()
    if (userData) {
      rmSync(userData, { recursive: true, force: true })
    }
  })

  it('serves health', async () => {
    const response = await fetch(`${artifacts.baseUrl}/health`)
    expect(await response.json()).toEqual({ ok: true })
  })

  it('shares, lists, updates and unshares through the Mac service', async () => {
    const shared = ok(await service.share(request('/work/hello.html')))
    expect(shared.shareUrl).toBe(`${artifacts.baseUrl}/a/${shared.artifact.slug}`)
    expect(shared.artifact).toMatchObject({
      version: 1,
      title: 'Hello page',
      originalFileName: 'hello.html',
      sourceContentType: 'text/html',
      renderedContentType: 'text/html',
      deletedAt: null
    })
    expect(Date.parse(shared.artifact.expiresAt)).toBeGreaterThan(Date.now())

    const link = ok(await service.getPublishedLink(request('/work/hello.html')))
    expect(link?.shareUrl).toBe(shared.shareUrl)

    const listed = ok(await service.list({ apiUrl: artifacts.baseUrl, authToken: token }))
    expect(listed.artifacts.map((item) => item.artifact.slug)).toContain(shared.artifact.slug)

    // Another profile sees none of it.
    const other = ok(await service.list({ apiUrl: artifacts.baseUrl, authToken: otherToken }))
    expect(other.artifacts).toHaveLength(0)

    // update sends the saved edit token.
    const updated = ok(
      await service.update(request('/work/hello.html', { content: '<p>v2</p>', title: 'v2' }))
    )
    expect(updated.artifact.slug).toBe(shared.artifact.slug)
    expect(updated.artifact.title).toBe('v2')
    expect(updated.artifact.byteSize).toBe(9)
    expect(await (await fetch(shared.shareUrl)).text()).toBe('<p>v2</p>')

    // publish on the same file updates in place.
    const published = ok(
      await service.publish(request('/work/hello.html', { content: '<p>v3</p>' }))
    )
    expect(published.change).toBe('updated')

    ok(
      await service.unshare({
        sourceKey: '/work/hello.html',
        apiUrl: artifacts.baseUrl,
        authToken: token
      })
    )
    expect((await fetch(shared.shareUrl)).status).toBe(404)
    const after = ok(await service.list({ apiUrl: artifacts.baseUrl, authToken: token }))
    expect(after.artifacts.map((item) => item.artifact.slug)).not.toContain(shared.artifact.slug)
  })

  it('deletes from the list without an edit token, and twice is fine', async () => {
    const shared = ok(await service.share(request('/work/delete-me.html')))
    ok(await service.delete(shared.artifact.slug, { apiUrl: artifacts.baseUrl, authToken: token }))
    // The Mac treats artifact_not_found on delete as done.
    ok(await service.delete(shared.artifact.slug, { apiUrl: artifacts.baseUrl, authToken: token }))
    expect((await fetch(shared.shareUrl)).status).toBe(404)
  })

  it('refuses a wrong edit token and someone else’s artifact', async () => {
    const created = await artifactRequest<ArtifactListItem & { editToken: string }>(
      artifacts.baseUrl,
      token,
      '',
      { method: 'POST', body: { content: '# x', contentType: 'text/markdown', fileName: 'x.md' } }
    )
    const slug = `/${created.artifact.slug}`
    const body = { content: 'changed', contentType: 'text/markdown', fileName: 'x.md' }
    await expect(
      artifactRequest(artifacts.baseUrl, token, slug, { method: 'PUT', body, editToken: 'fae_bad' })
    ).rejects.toMatchObject({ statusCode: 403, errorCode: 'invalid_edit_token' })
    await expect(
      artifactRequest(artifacts.baseUrl, token, slug, { method: 'PUT', body })
    ).rejects.toMatchObject({ statusCode: 403, errorCode: 'edit_token_required' })
    await expect(
      artifactRequest(artifacts.baseUrl, token, slug, { method: 'DELETE', editToken: 'fae_bad' })
    ).rejects.toMatchObject({ statusCode: 403 })
    // Another profile, even with the right edit token, finds nothing.
    await expect(
      artifactRequest(artifacts.baseUrl, otherToken, slug, {
        method: 'PUT',
        body,
        editToken: created.editToken
      })
    ).rejects.toMatchObject({ statusCode: 404, errorCode: 'artifact_not_found' })
    const page = await fetch(created.shareUrl)
    expect(await page.text()).toContain('<h1>x</h1>')
  })

  it('answers a repeated create with the same Idempotency-Key once', async () => {
    const body = { content: '<p>once</p>', contentType: 'text/html', fileName: 'once.html' }
    const send = (content = body.content) =>
      artifactRequest<ArtifactListItem & { editToken: string }>(artifacts.baseUrl, token, '', {
        method: 'POST',
        body: { ...body, content },
        idempotencyKey: 'key-123'
      })
    const first = await send()
    const second = await send()
    expect(second.artifact.slug).toBe(first.artifact.slug)
    expect(second.editToken).toBe(first.editToken)
    await expect(send('<p>different</p>')).rejects.toMatchObject({
      statusCode: 422,
      errorCode: 'idempotency_key_reused'
    })
  })

  it('serves HTML in a sandbox and Markdown as a safe page', async () => {
    const html = ok(await service.share(request('/work/page.html')))
    const page = await fetch(`${html.shareUrl}?embed=1`)
    expect(page.status).toBe(200)
    expect(page.headers.get('content-security-policy')).toBe(HTML_ARTIFACT_CSP)
    expect(page.headers.get('content-security-policy')).toMatch(/^sandbox allow-scripts/)
    expect(page.headers.get('content-security-policy')).not.toContain('allow-same-origin')
    expect(page.headers.get('x-content-type-options')).toBe('nosniff')
    expect(page.headers.get('content-type')).toBe('text/html; charset=utf-8')
    expect(page.headers.get('set-cookie')).toBeNull()
    expect(await page.text()).toContain('<script>document.title')

    const md = ok(
      await service.share(
        request('/work/notes.md', {
          content: '# Notes\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1)) **bold**',
          contentType: 'text/markdown',
          fileName: 'notes.md',
          title: undefined
        })
      )
    )
    const rendered = await fetch(md.shareUrl)
    const text = await rendered.text()
    expect(rendered.headers.get('content-security-policy')).toContain("default-src 'none'")
    expect(rendered.headers.get('content-security-policy')).not.toContain('allow-scripts')
    expect(text).toContain('<h1>Notes</h1>')
    expect(text).toContain('<strong>bold</strong>')
    expect(text).toContain('<title>notes.md</title>')
    expect(text).not.toContain('<script>')
    expect(text).not.toContain('href="javascript:')

    const missing = await fetch(`${artifacts.baseUrl}/a/does-not-exist`)
    expect(missing.status).toBe(404)
    expect(await missing.text()).toContain('Not found')
  })

  it('pages the list with a cursor', async () => {
    const fresh = await signIn(auth.baseUrl, 'local-profile-pages')
    for (const name of ['one', 'two', 'three']) {
      await artifactRequest(artifacts.baseUrl, fresh, '', {
        method: 'POST',
        body: { content: name, contentType: 'text/markdown', fileName: `${name}.md` }
      })
    }
    const first: ArtifactListPage = await (
      await fetch(`${artifacts.baseUrl}/v1/artifacts?limit=2`, {
        headers: { authorization: `Bearer ${fresh}` }
      })
    ).json()
    expect(first.artifacts).toHaveLength(2)
    expect(first.nextCursor).toBeTruthy()
    const second = ok(
      await service.list({ apiUrl: artifacts.baseUrl, authToken: fresh, cursor: first.nextCursor })
    )
    expect(second.artifacts).toHaveLength(1)
    expect(second.nextCursor).toBeUndefined()
    const names = [...first.artifacts, ...second.artifacts].map((i) => i.artifact.originalFileName)
    expect(names.sort()).toEqual(['one.md', 'three.md', 'two.md'])
  })

  it('refuses requests without a valid sign-in', async () => {
    const bare = await fetch(`${artifacts.baseUrl}/v1/artifacts`)
    expect(bare.status).toBe(401)
    expect(await bare.json()).toEqual({ code: 'invalid_access_token' })
    await expect(artifactRequest(artifacts.baseUrl, 'fra_not-real', '')).rejects.toMatchObject({
      statusCode: 401,
      errorCode: 'invalid_access_token'
    })
  })
})

describe('artifacts-server rate limit', () => {
  let auth: Running
  let artifacts: Running

  beforeAll(async () => {
    auth = await startRelayAuth()
    artifacts = await startArtifacts(auth.baseUrl, { WRITES_PER_HOUR: '1' })
  })
  afterAll(async () => {
    await artifacts?.close()
    await auth?.close()
  })

  it('answers 429 in the shape the Mac reads', async () => {
    const token = await signIn(auth.baseUrl, 'local-profile-limit')
    const body = { content: 'x', contentType: 'text/markdown', fileName: 'x.md' }
    await artifactRequest(artifacts.baseUrl, token, '', { method: 'POST', body })
    const error = await artifactRequest(artifacts.baseUrl, token, '', {
      method: 'POST',
      body
    }).catch((caught: unknown) => caught)
    expect(error).toMatchObject({
      statusCode: 429,
      code: 'artifact_rate_limited',
      data: { scope: 'account', limit: 1, windowSeconds: 3600 }
    })
  })
})
