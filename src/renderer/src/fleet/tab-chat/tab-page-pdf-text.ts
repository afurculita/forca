// Forca fork: the text of a PDF a browser tab shows, for the floating tab chat. Chromium's PDF
// viewer draws the file in a plugin, so the page itself has no text to read. We fetch the bytes
// inside the page (same sign-in, same origin) and read them with pdf.js, loaded only when a PDF
// is asked about.
import { TAB_CHAT_BODY_CHARS } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'

/** Bigger files are not read: the chat only sends the start of the text anyway. */
const MAX_PDF_BYTES = 60 * 1024 * 1024
const CACHE_SIZE = 4

/** Runs in the page: null when it is not a PDF, else the file as a data URL. */
export const PDF_BYTES_SCRIPT = `(async () => {
  const isPdf =
    document.contentType === 'application/pdf' ||
    !!document.querySelector('embed[type="application/pdf"], embed[type="application/x-google-chrome-pdf"]')
  if (!isPdf) return null
  const response = await fetch(location.href, { credentials: 'include' })
  if (!response.ok) return null
  const blob = await response.blob()
  if (blob.size > ${MAX_PDF_BYTES}) return null
  return await new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(blob)
  })
})()`

const cache = new Map<string, string>()

function bytesFromDataUrl(dataUrl: string): Uint8Array | null {
  const comma = dataUrl.indexOf(',')
  if (comma === -1) {
    return null
  }
  const binary = atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function extract(bytes: Uint8Array): Promise<string> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  }
  const task = pdfjs.getDocument({ data: bytes, disableFontFace: true, verbosity: 0 })
  try {
    const doc = await task.promise
    const pages: string[] = []
    let length = 0
    let read = 0
    // Only as many pages as the chat can send: a 300-page report stays quick.
    for (let number = 1; number <= doc.numPages && length < TAB_CHAT_BODY_CHARS; number++) {
      const page = await doc.getPage(number)
      try {
        const content = await page.getTextContent()
        const text = content.items
          .map((item) => ('str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : ''))
          .join('')
          .trim()
        const part = `--- page ${number} ---\n${text}`
        pages.push(part)
        length += part.length
        read = number
      } finally {
        page.cleanup()
      }
    }
    const head =
      read < doc.numPages
        ? `PDF with ${doc.numPages} pages. Text of pages 1 to ${read} follows.`
        : `PDF with ${doc.numPages} pages.`
    return [head, ...pages].join('\n\n')
  } finally {
    await task.destroy()
  }
}

/** The PDF's text from a data URL the page gave us, or '' when it cannot be read. */
export async function pdfTextFromDataUrl(url: string, dataUrl: string): Promise<string> {
  const cached = cache.get(url)
  if (cached !== undefined) {
    return cached
  }
  const bytes = bytesFromDataUrl(dataUrl)
  if (!bytes) {
    return ''
  }
  const text = await extract(bytes)
  cache.set(url, text)
  if (cache.size > CACHE_SIZE) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) {
      cache.delete(oldest)
    }
  }
  return text
}

/** Text already read for this address, so a follow-up question skips the download. */
export function cachedPdfText(url: string): string | undefined {
  return cache.get(url)
}
