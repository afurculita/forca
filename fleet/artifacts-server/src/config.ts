// Settings come only from the environment, so Coolify is the one place to change them.

export type ArtifactsConfig = {
  port: number
  // Folder for artifact files; must survive restarts.
  dataDir: string
  // relay-auth as this service reaches it; it answers who a sign-in token belongs to.
  authUrl: string
  // The public origin links are built on, for example https://share.fork.works.
  publicUrl: string
  // How long a link lives after its last share or update.
  retentionDays: number
  // How long an expired artifact stays listed (as expired) before its files are removed.
  purgeAfterDays: number
  // Per signed-in profile, per hour.
  writesPerHour: number
  readsPerHour: number
}

const DEFAULT_PORT = 8080

function origin(value: string, name: string, allowHttp: boolean): string {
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
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && (allowHttp || loopback))) {
    throw new Error(`${name} must use https`)
  }
  return value
}

function wholeNumber(value: string | undefined, name: string, fallback: number, max: number) {
  if (!value) {
    return fallback
  }
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > max) {
    throw new Error(`${name} must be a whole number from 0 to ${max}`)
  }
  return parsed
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ArtifactsConfig {
  return {
    port: wholeNumber(env.PORT?.trim(), 'PORT', DEFAULT_PORT, 65535),
    dataDir: env.DATA_DIR?.trim() || '/data',
    // Inside Coolify's network the sign-in service is plain http by container name.
    authUrl: origin(env.AUTH_URL?.trim() || 'http://forca-relay-auth:8080', 'AUTH_URL', true),
    publicUrl: origin(env.PUBLIC_URL?.trim() || 'https://share.fork.works', 'PUBLIC_URL', false),
    retentionDays: wholeNumber(env.RETENTION_DAYS?.trim(), 'RETENTION_DAYS', 90, 3650) || 90,
    purgeAfterDays: wholeNumber(env.PURGE_AFTER_DAYS?.trim(), 'PURGE_AFTER_DAYS', 30, 3650),
    writesPerHour: wholeNumber(env.WRITES_PER_HOUR?.trim(), 'WRITES_PER_HOUR', 300, 1_000_000),
    readsPerHour: wholeNumber(env.READS_PER_HOUR?.trim(), 'READS_PER_HOUR', 3000, 1_000_000)
  }
}
