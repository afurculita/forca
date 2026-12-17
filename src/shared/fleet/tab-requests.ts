import type { TabHeader } from './tab-network-headers'

// Forca fork (LOCAL-274, LOCAL-275): a tab's recent requests, recorded through CDP's Network
// domain only while its Requests dialog is open. Main keeps the last few per page, in memory
// only: their headers can hold sign-in cookies and tokens, so nothing here is logged or saved.

export const FLEET_TAB_REQUESTS_CHANNELS = {
  start: 'fleet:tabRequests:start',
  stop: 'fleet:tabRequests:stop',
  list: 'fleet:tabRequests:list',
  detail: 'fleet:tabRequests:detail',
  responseBody: 'fleet:tabRequests:responseBody',
  /** Main → app windows: a recording tab's list changed (its page id only). */
  changed: 'fleet:tabRequests:changed'
} as const

export const MAX_TAB_REQUESTS = 50
/** Longer request bodies are cut, and say so. */
export const MAX_REQUEST_BODY_CHARS = 64_000

export type TabRequestSummary = {
  /** CDP's request id, unique within the page. */
  id: string
  method: string
  url: string
  /** CDP resource type: `Fetch`, `XHR`, `Document`… */
  type: string
  /** Null while the answer has not come, or when the request failed. */
  status: number | null
  mimeType: string | null
  failed: boolean
  /** Wall-clock milliseconds. */
  time: number
}

export type TabRequestDetail = TabRequestSummary & {
  /** All request headers Chromium sent, cookies included when it reported them. */
  headers: TabHeader[]
  body: string | null
  bodyTruncated: boolean
  /** The answer's headers, for a fake that starts from them. */
  responseHeaders: TabHeader[]
}

export type TabResponseBody = { text: string; truncated: boolean }

export type FleetTabRequestsApi = {
  /** Starts recording the tab's requests; false when the page or its debugger is not free. */
  start: (browserPageId: string) => Promise<boolean>
  stop: (browserPageId: string) => Promise<void>
  /** Newest last. */
  list: (browserPageId: string) => Promise<TabRequestSummary[]>
  detail: (browserPageId: string, requestId: string) => Promise<TabRequestDetail | null>
  /** The answer's text while the page still holds it; null for binary or gone answers. */
  responseBody: (browserPageId: string, requestId: string) => Promise<TabResponseBody | null>
  /** Called with the page id when its list changed. Returns unsubscribe. */
  onChanged: (listener: (browserPageId: string) => void) => () => void
}

/** Only the calls a person would fake or replay; images, scripts and styles crowd them out. */
export const RECORDED_REQUEST_TYPES = new Set(['Document', 'XHR', 'Fetch', 'EventSource', 'Other'])
