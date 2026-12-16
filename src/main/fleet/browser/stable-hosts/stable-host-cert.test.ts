import { X509Certificate, generateKeyPairSync } from 'node:crypto'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildSelfSignedCertificate } from './stable-host-cert-der'
import { loadOrCreateStableHostCertificate } from './stable-host-cert-store'
import {
  CERTIFICATE_TRUSTED,
  stableHostCertificateVerdict,
  USE_CHROMIUM_RESULT
} from './stable-host-cert-trust'

vi.mock('electron', () => ({}))

const dirs: string[] = []

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'forca-https-'))
  dirs.push(dir)
  return join(dir, 'forca-local-https')
}

afterEach(async () => {
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true })
  }
})

describe('buildSelfSignedCertificate', () => {
  it('writes a certificate Node can read, signed by its own key, for the given names', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const der = buildSelfSignedCertificate({
      privateKey,
      publicKey,
      commonName: 'Test',
      dnsNames: ['forca.localhost', '*.forca.localhost'],
      notBefore: new Date('2026-01-01T00:00:00Z'),
      notAfter: new Date('2051-02-01T00:00:00Z'),
      serial: Buffer.from([0x41, 0x02, 0x03])
    })
    const cert = new X509Certificate(der)
    expect(cert.subject).toBe('CN=Test')
    expect(cert.subjectAltName).toBe('DNS:forca.localhost, DNS:*.forca.localhost')
    expect(cert.verify(publicKey)).toBe(true)
    expect(cert.checkPrivateKey(privateKey)).toBe(true)
    expect(cert.ca).toBe(false)
    expect(cert.serialNumber).toBe('410203')
    expect(new Date(cert.validTo).toISOString()).toBe('2051-02-01T00:00:00.000Z')
  })
})

describe('loadOrCreateStableHostCertificate', () => {
  it('makes the key once, keeps it owner-only, and reuses it', async () => {
    const dir = await tempDir()
    const first = await loadOrCreateStableHostCertificate(dir)
    expect((await stat(dir)).mode & 0o777).toBe(0o700)
    expect((await stat(join(dir, 'key.pem'))).mode & 0o777).toBe(0o600)
    expect((await stat(join(dir, 'cert.pem'))).mode & 0o777).toBe(0o600)
    expect(await readFile(join(dir, 'key.pem'), 'utf8')).toBe(first.key)
    const again = await loadOrCreateStableHostCertificate(dir)
    expect(again.fingerprint256).toBe(first.fingerprint256)
  })

  it('makes a new one when the old one is about to run out', async () => {
    const dir = await tempDir()
    const first = await loadOrCreateStableHostCertificate(dir, new Date('2026-01-01T00:00:00Z'))
    const later = await loadOrCreateStableHostCertificate(dir, new Date('2027-01-15T00:00:00Z'))
    expect(later.fingerprint256).not.toBe(first.fingerprint256)
  })
})

describe('stableHostCertificateVerdict', () => {
  it('trusts our certificate only on a stable name, and nothing else', async () => {
    const ours = await loadOrCreateStableHostCertificate(await tempDir())
    const other = await loadOrCreateStableHostCertificate(await tempDir())
    const verdict = (hostname: string, data: string): number =>
      stableHostCertificateVerdict({ hostname, certificate: { data } }, ours.fingerprint256)

    expect(verdict('feat.app.forca.localhost', ours.cert)).toBe(CERTIFICATE_TRUSTED)
    expect(verdict('FEAT.app.forca.localhost', ours.cert)).toBe(CERTIFICATE_TRUSTED)
    // Our certificate on any other host keeps Chromium's own answer (an error for it).
    expect(verdict('example.com', ours.cert)).toBe(USE_CHROMIUM_RESULT)
    expect(verdict('localhost', ours.cert)).toBe(USE_CHROMIUM_RESULT)
    expect(verdict('app.localhost', ours.cert)).toBe(USE_CHROMIUM_RESULT)
    expect(verdict('forca.localhost.example.com', ours.cert)).toBe(USE_CHROMIUM_RESULT)
    expect(verdict('a.b.c.forca.localhost', ours.cert)).toBe(USE_CHROMIUM_RESULT)
    // Someone else's certificate on a stable name is not ours.
    expect(verdict('feat.app.forca.localhost', other.cert)).toBe(USE_CHROMIUM_RESULT)
    expect(verdict('feat.app.forca.localhost', 'not a certificate')).toBe(USE_CHROMIUM_RESULT)
    // Before the certificate is loaded, nothing is trusted.
    expect(
      stableHostCertificateVerdict(
        { hostname: 'feat.app.forca.localhost', certificate: { data: ours.cert } },
        null
      )
    ).toBe(USE_CHROMIUM_RESULT)
  })
})
