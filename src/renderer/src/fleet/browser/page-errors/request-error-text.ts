import type { Translate } from '@/i18n/use-translate'
import type {
  RequestErrorNote,
  RequestErrorReason
} from '../../../../../shared/fleet/request-errors'

// Forca fork (LOCAL-266): the notes on blocked requests in the user's language. The English
// defaults match REQUEST_ERROR_COPY in shared/fleet/request-errors.ts (a test checks it).

function copy(
  t: Translate,
  reason: RequestErrorReason,
  vars: RequestErrorNote['vars']
): { problem: string; fix: string } {
  switch (reason) {
    case 'corsNoHeader':
      return {
        problem: t(
          'fleet.requestErrors.corsNoHeader',
          "The API at {{target}} does not allow this page's origin.",
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsNoHeaderFix',
          "Add {{origin}} to its CORS allow list, or call it through the dev server's proxy.",
          vars
        )
      }
    case 'corsWrongOrigin':
      return {
        problem: t(
          'fleet.requestErrors.corsWrongOrigin',
          "The API at {{target}} allows {{allowed}}, not this page's origin.",
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsWrongOriginFix',
          'Add {{origin}} to its CORS allow list.',
          vars
        )
      }
    case 'corsWildcardCredentials':
      return {
        problem: t(
          'fleet.requestErrors.corsWildcardCredentials',
          'The API at {{target}} allows every origin (*), which browsers refuse for requests that send cookies.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsWildcardCredentialsFix',
          'Send back the exact origin {{origin}} and Access-Control-Allow-Credentials: true.',
          vars
        )
      }
    case 'corsCredentials':
      return {
        problem: t(
          'fleet.requestErrors.corsCredentials',
          'The request sends cookies, but the API at {{target}} does not allow that.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsCredentialsFix',
          'Add Access-Control-Allow-Credentials: true to its CORS answer.',
          vars
        )
      }
    case 'corsPreflightStatus':
      return {
        problem: t(
          'fleet.requestErrors.corsPreflightStatus',
          "The API at {{target}} fails the browser's OPTIONS check that runs before the request.",
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsPreflightStatusFix',
          'Answer OPTIONS requests with 204 and the CORS headers, before any login check.',
          vars
        )
      }
    case 'corsHeader':
      return {
        problem: t(
          'fleet.requestErrors.corsHeader',
          'The API at {{target}} does not allow the {{header}} header.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsHeaderFix',
          'Add {{header}} to its Access-Control-Allow-Headers.',
          vars
        )
      }
    case 'corsMethod':
      return {
        problem: t(
          'fleet.requestErrors.corsMethod',
          'The API at {{target}} does not allow {{method}} requests from this page.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsMethodFix',
          'Add {{method}} to its Access-Control-Allow-Methods.',
          vars
        )
      }
    case 'corsPrivateNetwork':
      return {
        problem: t(
          'fleet.requestErrors.corsPrivateNetwork',
          'The browser blocked this page from calling {{target}} on this Mac or the local network.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsPrivateNetworkFix',
          'Open the page from localhost too, or have the server allow private network access.',
          vars
        )
      }
    case 'corsOther':
      return {
        problem: t(
          'fleet.requestErrors.corsOther',
          "The API at {{target}} refused this page's origin (CORS).",
          vars
        ),
        fix: t(
          'fleet.requestErrors.corsOtherFix',
          "Allow {{origin}} in its CORS settings, or call it through the dev server's proxy.",
          vars
        )
      }
    case 'mixedContent':
      return {
        problem: t(
          'fleet.requestErrors.mixedContent',
          'This https page asked for {{target}} over plain http, and the browser blocked it.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.mixedContentFix',
          'Load it over https, or use an address without http:// so it follows the page.',
          vars
        )
      }
    case 'cookieSameSite':
      return {
        problem: t(
          'fleet.requestErrors.cookieSameSite',
          'A cookie was left out because of its SameSite setting: it is not sent across sites.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.cookieSameSiteFix',
          'Serve the page and the API from the same site, or set the cookie with SameSite=None; Secure.',
          vars
        )
      }
    case 'cookieSecure':
      return {
        problem: t(
          'fleet.requestErrors.cookieSecure',
          'A cookie marked Secure was dropped because this page uses plain http.',
          vars
        ),
        fix: t(
          'fleet.requestErrors.cookieSecureFix',
          'Leave out Secure while developing, or open the page over https.',
          vars
        )
      }
    case 'csp':
      return {
        problem: t(
          'fleet.requestErrors.csp',
          "The page's Content Security Policy blocked {{target}} ({{directive}}).",
          vars
        ),
        fix: t(
          'fleet.requestErrors.cspFix',
          "Add {{target}} to {{directive}} in the page's Content-Security-Policy.",
          vars
        )
      }
  }
}

export function requestErrorText(
  t: Translate,
  note: RequestErrorNote
): { problem: string; fix: string } {
  return copy(t, note.reason, note.vars)
}
