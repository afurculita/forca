import { redactKagiSessionToken } from '#shared/browser/navigation/browser-url'
import { errorMessage } from '#shared/errors/error-message'
import { openInSystemBrowser } from '../../../fleet/link/system-browser'
import { safeOrigin } from '../browser-event-origin'

/** The OS browser takes the foreground, so callers pass only a non-server desktop user's click. */
export function openPopupInSystemBrowser(
  externalUrl: string,
  onOpened: (origin: string) => void
): void {
  const origin = safeOrigin(externalUrl)
  // Redact Kagi's bearer token first, and report success only after the OS handoff resolves.
  // Forca: openInSystemBrowser, so a Forca that is the default browser does not open it in itself.
  void openInSystemBrowser(redactKagiSessionToken(externalUrl)).then(
    () => onOpened(origin),
    (error: unknown) => {
      console.warn('[browser-manager] failed to open link in system browser', {
        origin,
        error: errorMessage(error)
      })
    }
  )
}
