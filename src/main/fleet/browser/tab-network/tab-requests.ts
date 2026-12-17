import type { WebContents } from 'electron'
import {
  acquireElectronDebugger,
  type ElectronDebuggerLease
} from '../../../browser/cdp/debugger/electron-debugger-lease'
import type { TabHeader } from '../../../../shared/fleet/tab-network-headers'
import {
  MAX_REQUEST_BODY_CHARS,
  MAX_TAB_REQUESTS,
  RECORDED_REQUEST_TYPES,
  type TabRequestDetail,
  type TabRequestSummary,
  type TabResponseBody
} from '../../../../shared/fleet/tab-requests'

// Forca fork (LOCAL-274, LOCAL-275): records a tab's recent requests with CDP's Network domain
// while its Requests dialog is open, on Orca's shared debugger lease. The list stays (bounded)
// after recording stops, in memory only. Requests hold cookies and tokens: never logged.

type Entry = TabRequestDetail

type Recorder = {
  lease: ElectronDebuggerLease | null
  onMessage: ((event: unknown, method: string, params: unknown, sessionId?: string) => void) | null
  onGone: (() => void) | null
  entries: Entry[]
  /** Full headers (cookies included) can arrive before the request itself. */
  extraHeaders: Map<string, TabHeader[]>
  /** Tells the dialog its list changed, at most once per `NOTIFY_MS`. */
  notifyTimer: ReturnType<typeof setTimeout> | null
}

const MAX_RESPONSE_CHARS = 500_000
const NOTIFY_MS = 300
const NETWORK_EVENTS = new Set([
  'Network.requestWillBeSent',
  'Network.requestWillBeSentExtraInfo',
  'Network.responseReceived',
  'Network.loadingFailed'
])
const recorders = new WeakMap<WebContents, Recorder>()

function record(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  return Object.fromEntries(Object.entries(value))
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function headerList(value: unknown): TabHeader[] {
  const headers = record(value)
  if (!headers) {
    return []
  }
  return Object.entries(headers).flatMap(([name, headerValue]) =>
    typeof headerValue === 'string' ? [{ name, value: headerValue }] : []
  )
}

function find(recorder: Recorder, id: string): Entry | undefined {
  return recorder.entries.find((entry) => entry.id === id)
}

function onRequest(recorder: Recorder, params: Record<string, unknown>): void {
  const id = text(params.requestId)
  const request = record(params.request)
  const type = text(params.type) ?? 'Other'
  if (!id || !request || !RECORDED_REQUEST_TYPES.has(type)) {
    return
  }
  const url = text(request.url) ?? ''
  if (!url.startsWith('http:') && !url.startsWith('https:')) {
    return
  }
  const body = text(request.postData)
  const wallTime = typeof params.wallTime === 'number' ? params.wallTime * 1000 : Date.now()
  const entry: Entry = {
    id,
    method: text(request.method) ?? 'GET',
    url,
    type,
    status: null,
    mimeType: null,
    failed: false,
    time: wallTime,
    headers: recorder.extraHeaders.get(id) ?? headerList(request.headers),
    body: body === null ? null : body.slice(0, MAX_REQUEST_BODY_CHARS),
    bodyTruncated: body !== null && body.length > MAX_REQUEST_BODY_CHARS,
    responseHeaders: []
  }
  recorder.extraHeaders.delete(id)
  // A redirect sends the same id again: the newer address replaces the older.
  recorder.entries = [...recorder.entries.filter((old) => old.id !== id), entry].slice(
    -MAX_TAB_REQUESTS
  )
}

function onMessage(recorder: Recorder, method: string, params: Record<string, unknown>): void {
  const id = text(params.requestId)
  if (method === 'Network.requestWillBeSent') {
    onRequest(recorder, params)
    return
  }
  if (!id) {
    return
  }
  const entry = find(recorder, id)
  if (method === 'Network.requestWillBeSentExtraInfo') {
    const headers = headerList(params.headers)
    if (entry) {
      entry.headers = headers
    } else if (recorder.extraHeaders.size < MAX_TAB_REQUESTS) {
      recorder.extraHeaders.set(id, headers)
    }
    return
  }
  if (!entry) {
    return
  }
  if (method === 'Network.responseReceived') {
    const response = record(params.response)
    entry.status = typeof response?.status === 'number' ? response.status : null
    entry.mimeType = text(response?.mimeType)
    entry.responseHeaders = headerList(response?.headers)
  } else if (method === 'Network.loadingFailed') {
    entry.failed = true
  }
}

function stopRecorder(guest: WebContents, recorder: Recorder): void {
  const { onMessage: listener, onGone } = recorder
  try {
    if (listener) {
      guest.debugger.off('message', listener)
    }
    if (onGone) {
      guest.debugger.off('detach', onGone)
      guest.off('destroyed', onGone)
    }
  } catch {
    // The page may be gone already.
  }
  recorder.onMessage = null
  recorder.onGone = null
  // Release last: other clients may keep the debugger, so Network stays as they left it.
  try {
    recorder.lease?.release()
  } catch {
    // The page may be gone already.
  }
  recorder.lease = null
  recorder.extraHeaders.clear()
  if (recorder.notifyTimer) {
    clearTimeout(recorder.notifyTimer)
    recorder.notifyTimer = null
  }
}

/** Starts recording; false when the debugger is not free (DevTools open, for one). */
export async function startTabRequests(guest: WebContents, onChange: () => void): Promise<boolean> {
  const recorder = recorders.get(guest) ?? {
    lease: null,
    onMessage: null,
    onGone: null,
    entries: [],
    extraHeaders: new Map(),
    notifyTimer: null
  }
  recorders.set(guest, recorder)
  if (recorder.lease && guest.debugger.isAttached()) {
    return true
  }
  stopRecorder(guest, recorder)
  try {
    recorder.lease = acquireElectronDebugger(guest)
  } catch {
    return false
  }
  const listener = (_event: unknown, method: string, params: unknown, sessionId?: string): void => {
    const values = record(params)
    // The page's own target only; frames in other processes have their own sessions.
    if (!sessionId && values) {
      onMessage(recorder, method, values)
      if (NETWORK_EVENTS.has(method) && !recorder.notifyTimer) {
        recorder.notifyTimer = setTimeout(() => {
          recorder.notifyTimer = null
          onChange()
        }, NOTIFY_MS)
      }
    }
  }
  const onGone = (): void => stopRecorder(guest, recorder)
  recorder.onMessage = listener
  recorder.onGone = onGone
  guest.debugger.on('message', listener)
  guest.debugger.on('detach', onGone)
  guest.once('destroyed', onGone)
  try {
    await guest.debugger.sendCommand('Network.enable')
    return true
  } catch {
    stopRecorder(guest, recorder)
    return false
  }
}

export function stopTabRequests(guest: WebContents): void {
  const recorder = recorders.get(guest)
  if (recorder) {
    stopRecorder(guest, recorder)
  }
}

function summary(entry: Entry): TabRequestSummary {
  return {
    id: entry.id,
    method: entry.method,
    url: entry.url,
    type: entry.type,
    status: entry.status,
    mimeType: entry.mimeType,
    failed: entry.failed,
    time: entry.time
  }
}

export function listTabRequests(guest: WebContents): TabRequestSummary[] {
  return (recorders.get(guest)?.entries ?? []).map(summary)
}

export function tabRequestDetail(guest: WebContents, id: string): TabRequestDetail | null {
  const recorder = recorders.get(guest)
  const entry = recorder ? find(recorder, id) : undefined
  return entry ? { ...entry, headers: [...entry.headers] } : null
}

function isTextual(mimeType: string | null): boolean {
  return (
    mimeType === null ||
    mimeType.startsWith('text/') ||
    /json|javascript|xml|x-www-form-urlencoded|graphql/.test(mimeType)
  )
}

/** The answer's text while the page still holds it; null for a binary or forgotten one. */
export async function tabResponseBody(
  guest: WebContents,
  id: string
): Promise<TabResponseBody | null> {
  const recorder = recorders.get(guest)
  const entry = recorder ? find(recorder, id) : undefined
  if (!entry || !isTextual(entry.mimeType) || !guest.debugger.isAttached()) {
    return null
  }
  try {
    const result = record(
      await guest.debugger.sendCommand('Network.getResponseBody', { requestId: id })
    )
    const body = text(result?.body)
    if (body === null) {
      return null
    }
    const decoded =
      result?.base64Encoded === true ? Buffer.from(body, 'base64').toString('utf8') : body
    return {
      text: decoded.slice(0, MAX_RESPONSE_CHARS),
      truncated: decoded.length > MAX_RESPONSE_CHARS
    }
  } catch {
    return null
  }
}
