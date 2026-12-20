// Forca fork: our own Artifacts server (fleet/artifacts-server) lives on fork.works, so the
// artifact API URL check (src/main/artifacts/artifact-cloud-config.ts) accepts that domain too.

const FORCA_ARTIFACTS_DOMAIN = 'fork.works'

export function isForcaArtifactsHost(hostname: string): boolean {
  return hostname === FORCA_ARTIFACTS_DOMAIN || hostname.endsWith(`.${FORCA_ARTIFACTS_DOMAIN}`)
}
