/**
 * Forca fork (fleet/plans/link-routing.md, step 7): a page's title, for asking Haiku about an
 * unsure link. Read only when the "Ask Haiku" switch is on; no cookies are sent.
 */

const TIMEOUT_MS = 2500
// A title sits near the top; this is enough HTML to find it.
const MAX_BYTES = 128 * 1024

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' '
}

export function titleFromHtml(html: string): string | null {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  const title = match?.[1]
    ?.replace(/&(amp|lt|gt|quot|nbsp|#39|#x27);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .trim()
  return title ? title : null
}

async function readStart(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) {
    return ''
  }
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  while (bytes < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    bytes += value.byteLength
    text += decoder.decode(value, { stream: true })
    if (/<\/title>/i.test(text)) {
      break
    }
  }
  void reader.cancel().catch(() => {})
  return text
}

export async function readPageTitle(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      credentials: 'omit',
      headers: { accept: 'text/html' },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
    if (!response.ok || !(response.headers.get('content-type') ?? '').includes('html')) {
      return null
    }
    return titleFromHtml(await readStart(response))
  } catch {
    return null
  }
}
