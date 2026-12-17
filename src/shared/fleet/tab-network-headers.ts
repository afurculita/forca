// Forca fork (LOCAL-276): extra request headers for one tab, e.g. `Authorization`, a feature
// flag or `X-Debug`. Values may be secrets: nothing here logs them, and nothing saves them.

export type TabHeader = { name: string; value: string }

export const MAX_TAB_HEADERS = 20
const MAX_VALUE_CHARS = 8_192
// An HTTP token (RFC 9110): what a header name may hold.
const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/
// Chromium sets these itself; overriding them breaks requests or is refused.
const NOT_ALLOWED = new Set(['host', 'content-length', 'connection', 'transfer-encoding'])

/** Why a header cannot be used, or null when it can. */
export function headerProblem(header: TabHeader): 'name' | 'value' | 'not-allowed' | null {
  const name = header.name.trim()
  if (!HEADER_NAME.test(name)) {
    return 'name'
  }
  if (NOT_ALLOWED.has(name.toLowerCase())) {
    return 'not-allowed'
  }
  if (header.value.length > MAX_VALUE_CHARS || /[\r\n\0]/.test(header.value)) {
    return 'value'
  }
  return null
}

/** Headers from the renderer, trimmed; null when any is not usable. A later name wins. */
export function parseTabHeaders(value: unknown): TabHeader[] | null {
  if (!Array.isArray(value) || value.length > MAX_TAB_HEADERS) {
    return null
  }
  const byName = new Map<string, TabHeader>()
  for (const item of value) {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('name' in item) ||
      !('value' in item) ||
      typeof item.name !== 'string' ||
      typeof item.value !== 'string'
    ) {
      return null
    }
    const header = { name: item.name.trim(), value: item.value.trim() }
    if (headerProblem(header)) {
      return null
    }
    byName.set(header.name.toLowerCase(), header)
  }
  return [...byName.values()]
}

/** An http(s) page origin such as `http://localhost:3000`, or null. */
export function headersOriginOf(url: string): string | null {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.origin : null
  } catch {
    return null
  }
}

/** `headers` added over `request` (CDP's header object), a name in any case replacing the old. */
export function withExtraHeaders(
  request: Record<string, string>,
  headers: readonly TabHeader[]
): TabHeader[] {
  const added = new Set(headers.map((header) => header.name.toLowerCase()))
  return [
    ...Object.entries(request)
      .filter(([name]) => !added.has(name.toLowerCase()))
      .map(([name, value]) => ({ name, value })),
    ...headers
  ]
}

/** CDP `Network.setExtraHTTPHeaders` takes an object by name. */
export function headerRecord(headers: readonly TabHeader[]): Record<string, string> {
  return Object.fromEntries(headers.map((header) => [header.name, header.value]))
}
