import type { TabHeader } from './tab-network-headers'

// Forca fork (LOCAL-275): a recorded request as a curl command, for the clipboard or a terminal.
// Sign-in headers (cookies, Authorization, API keys) stay out unless the person asks for them.

export type CurlRequest = {
  method: string
  url: string
  headers: readonly TabHeader[]
  body: string | null
}

export type CurlOptions = {
  includeSecrets: boolean
  /** One `\`-continued line per part, for reading; a single line for typing into a terminal. */
  multiline: boolean
}

const SECRET_HEADERS = new Set([
  'cookie',
  'authorization',
  'proxy-authorization',
  'x-api-key',
  'x-auth-token',
  'x-csrf-token',
  'x-xsrf-token'
])

// curl sets these itself from the address and body; Chromium's HTTP/2 names start with `:`.
const CURL_SETS = new Set(['host', 'content-length', 'connection', 'accept-encoding'])

export function isSecretHeader(name: string): boolean {
  return SECRET_HEADERS.has(name.toLowerCase())
}

/**
 * `value` as one shell word for bash and zsh. Plain text goes in single quotes, where `$`, backticks
 * and `\` are literal; a `'` closes, escapes and reopens. Text with line breaks or other control
 * characters uses `$'…'` instead, so the command stays on one line and a terminal never runs it
 * half-typed.
 */
export function shellQuote(value: string): string {
  // oxlint-disable-next-line no-control-regex -- control characters are what this looks for
  if (!/[\u0000-\u001f\u007f]/.test(value)) {
    return `'${value.replaceAll("'", `'\\''`)}'`
  }
  let quoted = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (char === '\\' || char === "'") {
      quoted += `\\${char}`
    } else if (char === '\n') {
      quoted += '\\n'
    } else if (char === '\r') {
      quoted += '\\r'
    } else if (char === '\t') {
      quoted += '\\t'
    } else if (code < 0x20 || code === 0x7f) {
      quoted += `\\x${code.toString(16).padStart(2, '0')}`
    } else {
      quoted += char
    }
  }
  return `$'${quoted}'`
}

/** The headers the command sends. */
export function curlHeaders(headers: readonly TabHeader[], includeSecrets: boolean): TabHeader[] {
  return headers.filter((header) => {
    const name = header.name.toLowerCase()
    return (
      !name.startsWith(':') && !CURL_SETS.has(name) && (includeSecrets || !isSecretHeader(name))
    )
  })
}

/** True when the request sent a header the command leaves out unless secrets are included. */
export function hasSecretHeaders(headers: readonly TabHeader[]): boolean {
  return headers.some((header) => isSecretHeader(header.name))
}

export function curlCommand(request: CurlRequest, options: CurlOptions): string {
  const method = request.method.toUpperCase()
  const body = request.body
  const parts = [`curl ${shellQuote(request.url)}`]
  // A body alone makes curl POST; any other method needs saying.
  if (!(method === 'GET' && body === null) && !(method === 'POST' && body !== null)) {
    parts.push(`-X ${shellQuote(method)}`)
  }
  const headers = request.headers
  for (const header of curlHeaders(headers, options.includeSecrets)) {
    parts.push(`-H ${shellQuote(`${header.name}: ${header.value}`)}`)
  }
  if (body !== null) {
    // --data-raw sends the text as it is: no `@file` reading, no stripped line breaks.
    parts.push(`--data-raw ${shellQuote(body)}`)
  }
  if (headers.some((header) => header.name.toLowerCase() === 'accept-encoding')) {
    parts.push('--compressed')
  }
  return parts.join(options.multiline ? ' \\\n  ' : ' ')
}
