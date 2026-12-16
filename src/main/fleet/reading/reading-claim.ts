// Forca fork: checks a claim (fleet/plans/wikipedia.md, step 4). "Check on Wikipedia" searches
// Wikipedia for the claim's words, reads the top 3 articles and asks Haiku for a verdict with a
// quote. "Does the source say this?" reads the page a footnote cites instead. Nothing is sent
// anywhere until the reader clicks; the claim goes only to Wikipedia search and the model.
import {
  buildClaimPrompt,
  claimSearchQuery,
  htmlToText,
  parseClaimReply,
  pickPassages,
  type ClaimCheckReply,
  type ClaimCheckRequest,
  type ClaimSource
} from '../../../shared/fleet/reading/reading-claim'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

const ARTICLES = 3
const FETCH_TIMEOUT_MS = 10_000
const MAX_PAGE_BYTES = 4_000_000
const USER_AGENT = 'Forca/1.0 (desktop reading mode)'
/** Tests only: a local stand-in for `https://<lang>.wikipedia.org/w/api.php`. */
const E2E_API = 'FORCA_E2E_WIKI_API'

function wikiApi(lang: string | undefined): URL {
  const e2e = process.env[E2E_API]
  if (e2e) {
    return new URL(e2e)
  }
  const code = lang && /^[a-z]{2,3}(?:-[a-z]{2,8})?$/i.test(lang) ? lang.toLowerCase() : 'en'
  return new URL(`https://${code}.wikipedia.org/w/api.php`)
}

function withTimeout(signal: AbortSignal | undefined): AbortSignal {
  const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

/** Reads at most `MAX_PAGE_BYTES` of a reply as text. */
async function readCapped(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) {
    return ''
  }
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < MAX_PAGE_BYTES) {
    const { done, value } = await reader.read()
    if (done || !value) {
      break
    }
    chunks.push(value)
    size += value.byteLength
  }
  await reader.cancel().catch(() => undefined)
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_PAGE_BYTES))
}

async function getJson(url: URL, signal: AbortSignal | undefined): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
    signal: withTimeout(signal)
  })
  if (!response.ok) {
    throw new Error(`Wikipedia answered ${response.status}`)
  }
  return JSON.parse(await readCapped(response))
}

function field(value: unknown, ...path: string[]): unknown {
  let at = value
  for (const key of path) {
    at = typeof at === 'object' && at !== null ? Reflect.get(at, key) : undefined
  }
  return at
}

async function searchTitles(api: URL, query: string, signal?: AbortSignal): Promise<string[]> {
  const url = new URL(api)
  url.search = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: String(ARTICLES),
    srprop: '',
    format: 'json',
    formatversion: '2'
  }).toString()
  const hits = field(await getJson(url, signal), 'query', 'search')
  return Array.isArray(hits)
    ? hits
        .map((hit) => field(hit, 'title'))
        .filter((title): title is string => typeof title === 'string')
    : []
}

/** An article's plain text through the API (one article per request: full text allows no more). */
async function articleText(api: URL, title: string, signal?: AbortSignal): Promise<string> {
  const url = new URL(api)
  url.search = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    exsectionformat: 'plain',
    redirects: '1',
    titles: title,
    format: 'json',
    formatversion: '2'
  }).toString()
  const pages = field(await getJson(url, signal), 'query', 'pages')
  const extract = Array.isArray(pages) ? field(pages[0], 'extract') : undefined
  return typeof extract === 'string' ? extract : ''
}

function articleUrl(api: URL, title: string): string {
  const base = process.env[E2E_API] ? api.origin : `https://${api.host}`
  return `${base}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
}

async function wikipediaSources(
  request: ClaimCheckRequest,
  signal?: AbortSignal
): Promise<ClaimSource[]> {
  const api = wikiApi(request.lang)
  // Search needs every word to match, so fewer words find more when the first try finds nothing.
  let titles = await searchTitles(api, claimSearchQuery(request.claim, 6), signal)
  if (titles.length === 0) {
    titles = await searchTitles(api, claimSearchQuery(request.claim, 3), signal)
  }
  const read = await Promise.all(
    titles.map(async (title) => {
      const text = await articleText(api, title, signal).catch(() => '')
      return text
        ? { title, url: articleUrl(api, title), text: pickPassages(text, request.claim) }
        : null
    })
  )
  return read.filter((source): source is ClaimSource => source !== null)
}

/** Hosts on this Mac or its network: a footnote link must not reach them. */
function isPrivateHost(host: string): boolean {
  const name = host.replace(/^\[|\]$/g, '').toLowerCase()
  return (
    name === 'localhost' ||
    name.endsWith('.localhost') ||
    name.endsWith('.local') ||
    name === '::1' ||
    /^(127|10|0)\./.test(name) ||
    name.startsWith('192.168.') ||
    name.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(name) ||
    /^f[cd][0-9a-f]{2}:/.test(name) ||
    name.startsWith('fe80:')
  )
}

async function readCitedPage(href: string, signal?: AbortSignal): Promise<string> {
  const url = new URL(href)
  if (!/^https?:$/.test(url.protocol) || (!process.env[E2E_API] && isPrivateHost(url.hostname))) {
    return ''
  }
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,text/plain;q=0.9' },
    redirect: 'follow',
    signal: withTimeout(signal)
  })
  const type = response.headers.get('content-type') ?? ''
  if (!response.ok || !/text\/html|text\/plain|application\/xhtml/i.test(type)) {
    return ''
  }
  const body = await readCapped(response)
  return /html/i.test(type) ? htmlToText(body) : body
}

function pageTitle(href: string): string {
  try {
    const url = new URL(href)
    return url.hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}

async function citedSources(
  request: ClaimCheckRequest,
  urls: string[],
  signal?: AbortSignal
): Promise<ClaimSource[]> {
  // The first link that reads is the source; the archive copy is the fallback.
  for (const href of urls) {
    const text = await readCitedPage(href, signal).catch(() => '')
    if (text.trim().length >= 80) {
      return [{ title: pageTitle(href), url: href, text: pickPassages(text, request.claim) }]
    }
  }
  return []
}

export async function checkClaim(
  host: TabChatHost,
  request: ClaimCheckRequest,
  signal?: AbortSignal
): Promise<ClaimCheckReply> {
  const urls = request.sourceUrls ?? []
  const sources =
    urls.length > 0
      ? await citedSources(request, urls, signal)
      : await wikipediaSources(request, signal)
  if (sources.length === 0) {
    return { kind: 'nothing', reason: urls.length > 0 ? 'unreadable' : 'no-articles' }
  }
  const raw = await runHaiku(
    host,
    `fleet-reading-claim:${request.pageId}`,
    buildClaimPrompt(request.claim, sources),
    signal
  )
  const reply = parseClaimReply(raw, sources)
  if (!reply) {
    throw new Error('The model gave no verdict')
  }
  return reply
}
