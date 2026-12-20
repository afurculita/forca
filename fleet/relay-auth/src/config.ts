// Settings come only from the environment, so Coolify secrets are the one place to change them.

export type RelayAuthConfig = {
  port: number
  // The token service's own https origin. The relay must have the same value in ORCA_RELAY_AUTH_ISSUER.
  issuer: string
  // The ES256 private key, as PKCS#8 PEM or a JWK JSON object.
  signingKey: string
  dataDir: string
  clientId: string
  // When set, the sign-in page asks for it before it approves.
  ownerPassword: string | undefined
  ownerId: string
  ownerEmail: string
  ownerName: string
  // Orca's sign-in server, asked about Orca access tokens. Null: Orca tokens are off.
  orcaAuthUrl: string | null
  // Lowercase emails whose Orca tokens we accept. Empty: every Orca token is refused.
  allowedEmails: string[]
}

const DEFAULT_PORT = 8080
const DEFAULT_CLIENT_ID = 'forca-desktop'
const DEFAULT_ORCA_AUTH_URL = 'https://login.onorca.dev'

function readOrcaAuthUrl(value: string | undefined): string | null {
  if (value === undefined) {
    return DEFAULT_ORCA_AUTH_URL
  }
  const trimmed = value.trim()
  return trimmed ? canonicalOrigin(trimmed, 'ORCA_AUTH_URL') : null
}

function readEmails(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

function canonicalOrigin(value: string, name: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${name} must be a URL origin`)
  }
  if (url.origin !== value) {
    throw new Error(`${name} must be an origin with no path or trailing slash`)
  }
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) {
    throw new Error(`${name} must use https outside loopback`)
  }
  return value
}

function readPort(value: string | undefined): number {
  if (!value) {
    return DEFAULT_PORT
  }
  const port = Number(value)
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('PORT must be a port number')
  }
  return port
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): RelayAuthConfig {
  const signingKey = env.SIGNING_KEY?.trim()
  if (!signingKey) {
    throw new Error('SIGNING_KEY is required (run npm run generate-key)')
  }
  const issuer = env.ISSUER?.trim()
  if (!issuer) {
    throw new Error('ISSUER is required (the https origin the Mac and relay know this service by)')
  }
  const dataDir = env.DATA_DIR?.trim()
  if (!dataDir) {
    throw new Error('DATA_DIR is required (a folder that survives restarts)')
  }
  return {
    port: readPort(env.PORT?.trim()),
    issuer: canonicalOrigin(issuer, 'ISSUER'),
    signingKey,
    dataDir,
    clientId: env.CLIENT_ID?.trim() || DEFAULT_CLIENT_ID,
    ownerPassword: env.OWNER_PASSWORD || undefined,
    ownerId: env.OWNER_ID?.trim() || 'forca-owner',
    ownerEmail: env.OWNER_EMAIL?.trim() || 'owner@forca.local',
    ownerName: env.OWNER_NAME?.trim() || 'Forca owner',
    orcaAuthUrl: readOrcaAuthUrl(env.ORCA_AUTH_URL),
    allowedEmails: readEmails(env.ALLOWED_EMAILS)
  }
}
