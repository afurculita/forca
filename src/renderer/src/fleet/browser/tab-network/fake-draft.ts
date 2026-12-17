import { isLocalPageUrl } from '../../../../../shared/fleet/local-pages'
import type { FakeResponse } from '../../../../../shared/fleet/tab-fakes'
import type { TabHeader } from '../../../../../shared/fleet/tab-network-headers'
import type { TabRequestDetail } from '../../../../../shared/fleet/tab-requests'

// Forca fork (LOCAL-274): a fake being written, and how one starts from a recorded request.

/** The editor's fields; headers as `Name: value` lines. */
export type FakeDraft = {
  id: string
  method: string
  pattern: string
  status: string
  headers: string
  body: string
}

export function newFakeId(): string {
  return `fake-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export const EMPTY_DRAFT: Omit<FakeDraft, 'id'> = {
  method: 'GET',
  pattern: '',
  status: '200',
  headers: '',
  body: ''
}

export function draftOf(fake: FakeResponse): FakeDraft {
  return {
    ...fake,
    status: String(fake.status),
    headers: fake.headers.map((header) => `${header.name}: ${header.value}`).join('\n')
  }
}

/** `Name: value` lines to headers; null when a filled line has no name and colon. */
export function headersFromText(text: string): TabHeader[] | null {
  const headers: TabHeader[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) {
      continue
    }
    const colon = line.indexOf(':')
    if (colon <= 0) {
      return null
    }
    headers.push({ name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() })
  }
  return headers
}

/** The fake the draft describes, or null while a field is not a number or header list. */
export function fakeOfDraft(draft: FakeDraft): FakeResponse | null {
  const headers = headersFromText(draft.headers)
  const status = Number(draft.status.trim())
  if (!headers || !draft.status.trim() || Number.isNaN(status)) {
    return null
  }
  return {
    id: draft.id,
    method: draft.method,
    pattern: draft.pattern.trim(),
    status,
    headers,
    body: draft.body
  }
}

/**
 * A request's own answer as a fake to edit. A call to a local server keeps only its path, so the
 * fake still works when the server moves to another port.
 */
export function draftFromRequest(request: TabRequestDetail, body: string | null): FakeDraft {
  let pattern = request.url
  try {
    const url = new URL(request.url)
    pattern = isLocalPageUrl(request.url) ? url.pathname : `${url.origin}${url.pathname}`
  } catch {
    // Keep the whole address.
  }
  const contentType = request.responseHeaders.find(
    (header) => header.name.toLowerCase() === 'content-type'
  )
  return {
    id: newFakeId(),
    method: request.method.toUpperCase(),
    pattern,
    status: String(request.status ?? 200),
    headers: contentType ? `Content-Type: ${contentType.value}` : '',
    body: body ?? ''
  }
}
