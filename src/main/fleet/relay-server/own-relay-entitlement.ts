import type { OrcaCloudAuthConfig } from '../../orca-profiles/cloud-auth/profile-cloud-auth-config'

// Forca fork (FOR-483): with Orca sign-in and our own token service, our service decides who may
// use the relay (its ALLOWED_EMAILS list), so the Mac does not also need Orca's relay.use flag.
export function usesOwnRelayTokenService(
  config: Pick<OrcaCloudAuthConfig, 'apiBaseUrl' | 'relayTokenEndpoint'>
): boolean {
  if (!URL.canParse(config.apiBaseUrl) || !URL.canParse(config.relayTokenEndpoint)) {
    return false
  }
  return new URL(config.relayTokenEndpoint).origin !== new URL(config.apiBaseUrl).origin
}
