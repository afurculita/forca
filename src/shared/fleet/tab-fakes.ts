import { headerProblem, type TabHeader } from './tab-network-headers'

// Forca fork (LOCAL-274): fake answers for one tab's requests. "GET /api/cart gets a 500", or a
// fixed JSON body, without touching the server. Main answers matching requests itself through
// CDP Fetch.fulfillRequest; nothing reaches the network.

export type FakeResponse = {
  id: string
  /** `ANY`, or an upper-case method such as `GET`. */
  method: string
  /**
   * The address: a full `http(s)://host/path`, or a path such as `/api/cart`. `*` stands for any
   * text. Without `?` the query is ignored, so `/api/cart` also answers `/api/cart?id=3`.
   */
  pattern: string
  status: number
  headers: TabHeader[]
  body: string
}

export const FAKE_METHODS = ['ANY', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export const MAX_FAKES = 30
export const MAX_FAKE_BODY_CHARS = 200_000
const MAX_PATTERN_CHARS = 2_048
const METHOD = /^[A-Z]{1,16}$/

/** The pattern, trimmed; null when it is neither an http(s) address nor a path. */
export function fakePattern(value: string): string | null {
  const text = value.trim()
  if (!text || text.length > MAX_PATTERN_CHARS || /\s/.test(text) || text.includes('#')) {
    return null
  }
  if (text.startsWith('/')) {
    return text
  }
  // `*` may sit in the host, which URL refuses; check the address with it replaced.
  try {
    const url = new URL(text.replaceAll('*', 'x'))
    return url.protocol === 'http:' || url.protocol === 'https:' ? text : null
  } catch {
    return null
  }
}

export function isFakeStatus(value: number): boolean {
  return Number.isInteger(value) && value >= 100 && value <= 599
}

/** Why a fake cannot be used, or null when it can. */
export function fakeProblem(
  fake: Omit<FakeResponse, 'id'>
): 'pattern' | 'method' | 'status' | 'header' | 'body' | null {
  if (!fakePattern(fake.pattern)) {
    return 'pattern'
  }
  if (!METHOD.test(fake.method)) {
    return 'method'
  }
  if (!isFakeStatus(fake.status)) {
    return 'status'
  }
  if (fake.headers.some((header) => headerProblem(header))) {
    return 'header'
  }
  return fake.body.length > MAX_FAKE_BODY_CHARS ? 'body' : null
}

function readHeaders(value: unknown): TabHeader[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const headers: TabHeader[] = []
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
    headers.push({ name: item.name.trim(), value: item.value.trim() })
  }
  return headers
}

/** One fake from the renderer or from storage, checked; null when it is not usable. */
export function parseFake(value: unknown): FakeResponse | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('id' in value) ||
    !('method' in value) ||
    !('pattern' in value) ||
    !('status' in value) ||
    !('headers' in value) ||
    !('body' in value) ||
    typeof value.id !== 'string' ||
    typeof value.method !== 'string' ||
    typeof value.pattern !== 'string' ||
    typeof value.status !== 'number' ||
    typeof value.body !== 'string'
  ) {
    return null
  }
  const headers = readHeaders(value.headers)
  const pattern = fakePattern(value.pattern)
  if (!headers || !pattern || !value.id) {
    return null
  }
  const fake = {
    id: value.id,
    method: value.method.trim().toUpperCase(),
    pattern,
    status: value.status,
    headers,
    body: value.body
  }
  return fakeProblem(fake) ? null : fake
}

/** Fakes from the renderer; null when any is not usable. */
export function parseFakes(value: unknown): FakeResponse[] | null {
  if (!Array.isArray(value) || value.length > MAX_FAKES) {
    return null
  }
  const fakes: FakeResponse[] = []
  for (const item of value) {
    const fake = parseFake(item)
    if (!fake) {
      return null
    }
    fakes.push(fake)
  }
  return fakes
}

function patternRegExp(pattern: string): RegExp {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${source}$`)
}

/** True when `url` is an address `pattern` stands for. */
export function patternMatches(pattern: string, url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  const withQuery = pattern.includes('?')
  const target = `${pattern.startsWith('/') ? '' : parsed.origin}${parsed.pathname}${
    withQuery ? parsed.search : ''
  }`
  return patternRegExp(pattern).test(target)
}

/** The first fake that answers `method url`, or null. `ANY` never answers a CORS preflight. */
export function findFake(
  fakes: readonly FakeResponse[],
  method: string,
  url: string
): FakeResponse | null {
  const upper = method.toUpperCase()
  return (
    fakes.find(
      (fake) =>
        (fake.method === upper || (fake.method === 'ANY' && upper !== 'OPTIONS')) &&
        patternMatches(fake.pattern, url)
    ) ?? null
  )
}

/**
 * CDP Fetch `urlPattern` covering every address `pattern` matches (more is fine: a paused request
 * no fake answers just goes on). `*` stays a wildcard; `?` and `\` are escaped.
 */
export function fakeFetchPattern(pattern: string): string {
  const escaped = pattern.replace(/[\\?]/g, (char) => `\\${char}`)
  return pattern.startsWith('/') ? `*${escaped}*` : `${escaped}*`
}

function hasHeader(headers: readonly TabHeader[], name: string): boolean {
  return headers.some((header) => header.name.toLowerCase() === name)
}

function looksLikeJson(body: string): boolean {
  try {
    JSON.parse(body)
    return true
  } catch {
    return false
  }
}

/**
 * The headers a fake answers with: a Content-Type when it has none, and CORS permission for the
 * page's `origin` when the request came from another site and the fake does not say otherwise.
 */
export function fakeResponseHeaders(fake: FakeResponse, origin: string | null): TabHeader[] {
  const headers = [...fake.headers]
  if (!hasHeader(headers, 'content-type')) {
    headers.push({
      name: 'Content-Type',
      value: looksLikeJson(fake.body)
        ? 'application/json; charset=utf-8'
        : 'text/plain; charset=utf-8'
    })
  }
  if (origin && !hasHeader(headers, 'access-control-allow-origin')) {
    headers.push(
      { name: 'Access-Control-Allow-Origin', value: origin },
      { name: 'Access-Control-Allow-Credentials', value: 'true' }
    )
  }
  return headers
}

/** The CORS preflight answer for a request a fake will answer, so the browser sends it. */
export function preflightHeaders(origin: string, method: string, headers: string): TabHeader[] {
  return [
    { name: 'Access-Control-Allow-Origin', value: origin },
    { name: 'Access-Control-Allow-Credentials', value: 'true' },
    { name: 'Access-Control-Allow-Methods', value: method },
    ...(headers ? [{ name: 'Access-Control-Allow-Headers', value: headers }] : []),
    { name: 'Access-Control-Max-Age', value: '5' }
  ]
}

/** `GET /api/cart → 500` for the chip and lists. */
export function fakeLabel(fake: Pick<FakeResponse, 'method' | 'pattern' | 'status'>): string {
  const method = fake.method === 'ANY' ? '' : `${fake.method} `
  // A full address shows as its path; the chip has little room.
  const where = fake.pattern.replace(/^https?:\/\/[^/]+/, '') || '/'
  return `${method}${where} → ${fake.status}`
}
