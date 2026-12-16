// Forca fork (LOCAL-259): Forca's own key and certificate for https on the stable names. Made once
// per install and kept in Forca's user data folder, readable by this user only. Nothing goes into
// the keychain or any trust store; only Forca's browser sessions accept it (stable-host-cert-trust).
import { X509Certificate, createPrivateKey, generateKeyPairSync, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { STABLE_HOST_SUFFIX } from '../../../../shared/fleet/stable-hosts'
import { buildSelfSignedCertificate } from './stable-host-cert-der'

export type StableHostCertificate = {
  key: string
  cert: string
  /** `AB:CD:…`, as `X509Certificate.fingerprint256` gives it. */
  fingerprint256: string
}

const KEY_FILE = 'key.pem'
const CERT_FILE = 'cert.pem'
const DAY_MS = 24 * 60 * 60 * 1000
// Chromium's longest allowed server certificate life; renewed a month before it ends.
const VALID_DAYS = 397
const RENEW_DAYS = 30
const DNS_NAMES = [STABLE_HOST_SUFFIX.slice(1), `*${STABLE_HOST_SUFFIX}`]

function pem(label: string, der: Buffer): string {
  const lines = der.toString('base64').match(/.{1,64}/g) ?? []
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`
}

async function readUsable(dir: string, now: Date): Promise<StableHostCertificate | null> {
  try {
    const [key, cert] = await Promise.all([
      readFile(join(dir, KEY_FILE), 'utf8'),
      readFile(join(dir, CERT_FILE), 'utf8')
    ])
    const parsed = new X509Certificate(cert)
    const fresh = Date.parse(parsed.validTo) - now.getTime() > RENEW_DAYS * DAY_MS
    return fresh && parsed.checkPrivateKey(createPrivateKey(key))
      ? { key, cert, fingerprint256: parsed.fingerprint256 }
      : null
  } catch {
    return null
  }
}

async function writeOwnerOnly(file: string, text: string): Promise<void> {
  await writeFile(file, text, { mode: 0o600 })
  // `mode` only applies to a new file; an older one keeps its own until told.
  await chmod(file, 0o600)
}

/** The install's certificate, made now when there is none yet or it is about to run out. */
export async function loadOrCreateStableHostCertificate(
  dir: string,
  now = new Date()
): Promise<StableHostCertificate> {
  const existing = await readUsable(dir, now)
  if (existing) {
    return existing
  }
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const serial = randomBytes(16)
  serial[0] = (serial[0] & 0x3f) | 0x40
  const der = buildSelfSignedCertificate({
    privateKey,
    publicKey,
    commonName: 'Forca local HTTPS (trusted only inside Forca)',
    dnsNames: DNS_NAMES,
    notBefore: new Date(now.getTime() - DAY_MS),
    notAfter: new Date(now.getTime() + VALID_DAYS * DAY_MS),
    serial
  })
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  const cert = pem('CERTIFICATE', der)
  await mkdir(dir, { recursive: true, mode: 0o700 })
  await chmod(dir, 0o700)
  await writeOwnerOnly(join(dir, KEY_FILE), key)
  await writeOwnerOnly(join(dir, CERT_FILE), cert)
  return { key, cert, fingerprint256: new X509Certificate(der).fingerprint256 }
}
