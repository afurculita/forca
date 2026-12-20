import { generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'
import { REFRESH_ROTATION_GRACE_MS, SessionStore } from '../src/session-store.js'
import { loadSigningKey } from '../src/signing-key.js'

const dirs: string[] = []
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'relay-auth-unit-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('config', () => {
  const base = { SIGNING_KEY: 'k', ISSUER: 'https://auth.forca.test', DATA_DIR: '/data' }

  it('refuses to start without a signing key, issuer or data folder', () => {
    expect(() => loadConfig({ ...base, SIGNING_KEY: '' })).toThrow(/SIGNING_KEY/)
    expect(() => loadConfig({ ...base, ISSUER: undefined })).toThrow(/ISSUER/)
    expect(() => loadConfig({ ...base, DATA_DIR: undefined })).toThrow(/DATA_DIR/)
  })

  it('wants the issuer as a bare https origin, like the relay', () => {
    expect(() => loadConfig({ ...base, ISSUER: 'https://auth.forca.test/' })).toThrow(/origin/)
    expect(() => loadConfig({ ...base, ISSUER: 'http://auth.forca.test' })).toThrow(/https/)
    expect(loadConfig({ ...base, ISSUER: 'http://127.0.0.1:9000' }).issuer).toBe(
      'http://127.0.0.1:9000'
    )
  })

  it('asks login.onorca.dev about Orca tokens unless ORCA_AUTH_URL says otherwise', () => {
    expect(loadConfig(base).orcaAuthUrl).toBe('https://login.onorca.dev')
    expect(loadConfig({ ...base, ORCA_AUTH_URL: '' }).orcaAuthUrl).toBeNull()
    expect(() => loadConfig({ ...base, ORCA_AUTH_URL: 'https://login.onorca.dev/' })).toThrow(
      /ORCA_AUTH_URL/
    )
  })

  it('reads ALLOWED_EMAILS as a lowercase list, empty by default', () => {
    expect(loadConfig(base).allowedEmails).toEqual([])
    expect(loadConfig({ ...base, ALLOWED_EMAILS: ' A@x.com,, b@Y.com ' }).allowedEmails).toEqual([
      'a@x.com',
      'b@y.com'
    ])
  })
})

describe('signing key', () => {
  it('reads a PEM (also with literal \\n) and a JWK to the same key id', async () => {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    const pem = privateKey.export({ format: 'pem', type: 'pkcs8' }).toString()
    const fromPem = await loadSigningKey(pem)
    const fromEscaped = await loadSigningKey(pem.replace(/\n/g, '\\n'))
    const fromJwk = await loadSigningKey(JSON.stringify(privateKey.export({ format: 'jwk' })))
    expect(fromEscaped.kid).toBe(fromPem.kid)
    expect(fromJwk.kid).toBe(fromPem.kid)
    expect(fromPem.publicJwk).not.toHaveProperty('d')
  })

  it('refuses keys the relay would not accept', async () => {
    const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
    await expect(
      loadSigningKey(rsa.export({ format: 'pem', type: 'pkcs8' }).toString())
    ).rejects.toThrow(/P-256/)
    const p384 = generateKeyPairSync('ec', { namedCurve: 'P-384' }).privateKey
    await expect(
      loadSigningKey(p384.export({ format: 'pem', type: 'pkcs8' }).toString())
    ).rejects.toThrow(/P-256/)
    const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    await expect(
      loadSigningKey(JSON.stringify(publicKey.export({ format: 'jwk' })))
    ).rejects.toThrow(/private/)
  })
})

describe('session store', () => {
  it('keeps only token hashes on disk and survives a restart', () => {
    const dir = tempDir()
    const issued = new SessionStore(dir).create('prof_1')
    const file = readFileSync(join(dir, 'relay-auth-sessions.json'), 'utf8')
    expect(file).not.toContain(issued.accessToken)
    expect(file).not.toContain(issued.refreshToken)
    expect(new SessionStore(dir).findByAccessToken(issued.accessToken)?.id).toBe(issued.session.id)
  })

  it('lets a lost refresh answer be retried within the grace, not after', () => {
    let now = 1_000_000
    const store = new SessionStore(tempDir(), () => now)
    const first = store.create('prof_1')
    const lost = store.rotate(first.refreshToken)
    expect(lost).not.toBeNull()
    now += 1000
    const retried = store.rotate(first.refreshToken)
    expect(retried).not.toBeNull()
    // The pair from the lost answer no longer works.
    expect(store.findByAccessToken(lost?.accessToken ?? '')).toBeNull()
    now += REFRESH_ROTATION_GRACE_MS + 1
    expect(store.rotate(first.refreshToken)).toBeNull()
    expect(store.rotate(retried?.refreshToken ?? '')).not.toBeNull()
  })
})
