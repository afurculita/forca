import { isLocalPageUrl } from './local-pages'

// Forca fork (LOCAL-266): plain-English notes for the console errors Chromium logs when it blocks a
// request: CORS, mixed content, cookies, Content Security Policy. Each note says what went wrong
// and what usually fixes it. The red error count's menu and "Fix with agent" show them.

export type RequestErrorKind = 'cors' | 'mixedContent' | 'cookie' | 'csp'

export type RequestErrorReason =
  | 'corsNoHeader'
  | 'corsWrongOrigin'
  | 'corsWildcardCredentials'
  | 'corsCredentials'
  | 'corsPreflightStatus'
  | 'corsHeader'
  | 'corsMethod'
  | 'corsPrivateNetwork'
  | 'corsOther'
  | 'mixedContent'
  | 'cookieSameSite'
  | 'cookieSecure'
  | 'csp'

export type RequestErrorVars = {
  /** What was asked for, short: `:8080` on the page's own host, else `host:port`. */
  target: string
  /** The page's origin, `http://localhost:3000`. */
  origin: string
  /** The origin the server allows instead (corsWrongOrigin). */
  allowed: string
  header: string
  method: string
  /** The CSP directive that blocked it, `connect-src`. */
  directive: string
}

export type RequestErrorNote = {
  kind: RequestErrorKind
  reason: RequestErrorReason
  vars: RequestErrorVars
}

/** The English copy; the renderer shows the same text through its translations. */
export const REQUEST_ERROR_COPY: Record<RequestErrorReason, { problem: string; fix: string }> = {
  corsNoHeader: {
    problem: "The API at {{target}} does not allow this page's origin.",
    fix: "Add {{origin}} to its CORS allow list, or call it through the dev server's proxy."
  },
  corsWrongOrigin: {
    problem: "The API at {{target}} allows {{allowed}}, not this page's origin.",
    fix: 'Add {{origin}} to its CORS allow list.'
  },
  corsWildcardCredentials: {
    problem:
      'The API at {{target}} allows every origin (*), which browsers refuse for requests that send cookies.',
    fix: 'Send back the exact origin {{origin}} and Access-Control-Allow-Credentials: true.'
  },
  corsCredentials: {
    problem: 'The request sends cookies, but the API at {{target}} does not allow that.',
    fix: 'Add Access-Control-Allow-Credentials: true to its CORS answer.'
  },
  corsPreflightStatus: {
    problem:
      "The API at {{target}} fails the browser's OPTIONS check that runs before the request.",
    fix: 'Answer OPTIONS requests with 204 and the CORS headers, before any login check.'
  },
  corsHeader: {
    problem: 'The API at {{target}} does not allow the {{header}} header.',
    fix: 'Add {{header}} to its Access-Control-Allow-Headers.'
  },
  corsMethod: {
    problem: 'The API at {{target}} does not allow {{method}} requests from this page.',
    fix: 'Add {{method}} to its Access-Control-Allow-Methods.'
  },
  corsPrivateNetwork: {
    problem:
      'The browser blocked this page from calling {{target}} on this Mac or the local network.',
    fix: 'Open the page from localhost too, or have the server allow private network access.'
  },
  corsOther: {
    problem: "The API at {{target}} refused this page's origin (CORS).",
    fix: "Allow {{origin}} in its CORS settings, or call it through the dev server's proxy."
  },
  mixedContent: {
    problem: 'This https page asked for {{target}} over plain http, and the browser blocked it.',
    fix: 'Load it over https, or use an address without http:// so it follows the page.'
  },
  cookieSameSite: {
    problem: 'A cookie was left out because of its SameSite setting: it is not sent across sites.',
    fix: 'Serve the page and the API from the same site, or set the cookie with SameSite=None; Secure.'
  },
  cookieSecure: {
    problem: 'A cookie marked Secure was dropped because this page uses plain http.',
    fix: 'Leave out Secure while developing, or open the page over https.'
  },
  csp: {
    problem: "The page's Content Security Policy blocked {{target}} ({{directive}}).",
    fix: "Add {{target}} to {{directive}} in the page's Content-Security-Policy."
  }
}

const NO_VARS: RequestErrorVars = {
  target: '',
  origin: '',
  allowed: '',
  header: '',
  method: '',
  directive: ''
}

function originOf(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.origin === 'null' ? '' : parsed.origin
  } catch {
    return ''
  }
}

/** `:8080` when the address is on the page's own local host, else `host:port`; the text as given when not a URL. */
export function shortTarget(url: string, pageUrl: string): string {
  try {
    const target = new URL(url)
    const page = originOf(pageUrl) ? new URL(pageUrl) : null
    const sameHost =
      page !== null &&
      (target.hostname === page.hostname || (isLocalPageUrl(url) && isLocalPageUrl(pageUrl)))
    if (sameHost && target.port) {
      return `:${target.port}`
    }
    return target.host
  } catch {
    return url
  }
}

function corsNote(message: string, sourceUrl: string): RequestErrorNote | null {
  const match =
    /Access to [\w ]+? at '([^']+)' from origin '([^']+)' has been blocked by CORS policy: (.*)/s.exec(
      message
    )
  if (!match) {
    return null
  }
  const [, url = '', origin = '', why = ''] = match
  const vars = { ...NO_VARS, target: shortTarget(url, origin || sourceUrl), origin }
  const note = (
    reason: RequestErrorReason,
    more: Partial<RequestErrorVars> = {}
  ): RequestErrorNote => ({ kind: 'cors', reason, vars: { ...vars, ...more } })
  const allowed = /'Access-Control-Allow-Origin' header has a value '([^']*)'/.exec(why)
  const header = /Request header field (\S+) is not allowed/.exec(why)
  const method = /Method (\S+) is not allowed/.exec(why)
  if (/address space|Private-Network|private network/i.test(why)) {
    return note('corsPrivateNetwork')
  }
  if (/must not be the wildcard '\*'/.test(why)) {
    return note('corsWildcardCredentials')
  }
  if (/'Access-Control-Allow-Credentials'/.test(why)) {
    return note('corsCredentials')
  }
  if (header) {
    return note('corsHeader', { header: header[1] ?? '' })
  }
  if (method) {
    return note('corsMethod', { method: method[1] ?? '' })
  }
  if (/preflight request doesn't pass access control check: It does not have HTTP ok/.test(why)) {
    return note('corsPreflightStatus')
  }
  if (allowed) {
    return note('corsWrongOrigin', { allowed: allowed[1] ?? '' })
  }
  if (/No 'Access-Control-Allow-Origin' header is present/.test(why)) {
    return note('corsNoHeader')
  }
  return note('corsOther')
}

function mixedContentNote(message: string): RequestErrorNote | null {
  const match =
    /^Mixed Content: The page at '([^']+)' was loaded over HTTPS, but requested an insecure [\w ]+? '([^']+)'\. This (?:request|content) has been blocked/.exec(
      message
    )
  if (!match) {
    return null
  }
  const [, page = '', url = ''] = match
  return {
    kind: 'mixedContent',
    reason: 'mixedContent',
    vars: { ...NO_VARS, target: url, origin: originOf(page) }
  }
}

function cookieNote(message: string): RequestErrorNote | null {
  if (!/cookie/i.test(message) || !/\b(?:blocked|rejected|dropped|ignored)\b/i.test(message)) {
    return null
  }
  if (/SameSite/i.test(message)) {
    return { kind: 'cookie', reason: 'cookieSameSite', vars: NO_VARS }
  }
  if (/\bSecure\b/.test(message)) {
    return { kind: 'cookie', reason: 'cookieSecure', vars: NO_VARS }
  }
  return null
}

function cspNote(message: string, sourceUrl: string): RequestErrorNote | null {
  const directive = /violates the following Content Security Policy directive: "([\w-]+)/.exec(
    message
  )
  if (!directive) {
    return null
  }
  const url = /^Refused to [\w ]+? '([^']+)'/.exec(message)?.[1]
  const inline = /^Refused to (?:execute|apply) (inline [\w ]+?) because/.exec(message)?.[1]
  const target = url ? shortTarget(url, sourceUrl) : (inline ?? 'a resource')
  return {
    kind: 'csp',
    reason: 'csp',
    vars: { ...NO_VARS, target, directive: directive[1] ?? '', origin: originOf(sourceUrl) }
  }
}

/** A note for one console error, or null when it is not a blocked request this knows. */
export function explainRequestError(message: string, sourceUrl: string): RequestErrorNote | null {
  return (
    corsNote(message, sourceUrl) ??
    mixedContentNote(message) ??
    cspNote(message, sourceUrl) ??
    cookieNote(message)
  )
}

/** Notes for a page's console errors, one per distinct cause, at most `max`. */
export function explainRequestErrors(
  errors: readonly { text: string; source: string }[],
  max = 3
): RequestErrorNote[] {
  const notes = new Map<string, RequestErrorNote>()
  for (const error of errors) {
    const note = explainRequestError(error.text, error.source)
    if (note) {
      notes.set(`${note.reason} ${JSON.stringify(note.vars)}`, note)
    }
  }
  return [...notes.values()].slice(-max)
}

function fill(template: string, vars: RequestErrorVars): string {
  return template.replace(/\{\{(\w+)\}\}/g, (whole, name: string) => {
    const value = Object.entries(vars).find(([key]) => key === name)?.[1]
    return value ?? whole
  })
}

/** The note in English, for the agent's prompt. */
export function requestErrorEnglish(note: RequestErrorNote): { problem: string; fix: string } {
  const copy = REQUEST_ERROR_COPY[note.reason]
  return { problem: fill(copy.problem, note.vars), fix: fill(copy.fix, note.vars) }
}
