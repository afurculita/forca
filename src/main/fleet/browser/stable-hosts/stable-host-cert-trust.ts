// Forca fork (LOCAL-259): Forca's browser sessions accept Forca's own certificate on the stable
// names, and nothing else changes. Chromium checks every certificate first; this only turns its
// "not trusted" into "trusted" when the host is `<worktree>.<repo>.forca.localhost` and the
// certificate is exactly ours. Every other host and certificate keeps Chromium's own answer, so
// upstream's certificate prompts work as before. No keychain or system trust store is touched.
import { X509Certificate } from 'node:crypto'
import type { Session } from 'electron'
import { isStableHostName } from '../../../../shared/fleet/stable-hosts'

/** Electron's verify-proc answers: trusted, or "use Chromium's own result". */
export const CERTIFICATE_TRUSTED = 0
export const USE_CHROMIUM_RESULT = -3

let trustedFingerprint: string | null = null

/** The fingerprint of Forca's own certificate, once it is loaded. */
export function trustStableHostCertificate(fingerprint256: string | null): void {
  trustedFingerprint = fingerprint256
}

function fingerprintOf(pem: string): string | null {
  try {
    return new X509Certificate(pem).fingerprint256
  } catch {
    return null
  }
}

export function stableHostCertificateVerdict(
  request: { hostname: string; certificate: { data: string } },
  ours: string | null
): number {
  if (!ours || !isStableHostName(request.hostname)) {
    return USE_CHROMIUM_RESULT
  }
  return fingerprintOf(request.certificate.data) === ours
    ? CERTIFICATE_TRUSTED
    : USE_CHROMIUM_RESULT
}

/** Called for each of Forca's browser sessions; the guest pages' certificates pass through it. */
export function installStableHostCertificateTrust(session: Session): void {
  session.setCertificateVerifyProc((request, callback) =>
    callback(stableHostCertificateVerdict(request, trustedFingerprint))
  )
}

export function removeStableHostCertificateTrust(session: Session): void {
  session.setCertificateVerifyProc(null)
}
