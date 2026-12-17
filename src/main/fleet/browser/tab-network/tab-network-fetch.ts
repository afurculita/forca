import type { WebContents } from 'electron'
import type { FleetTabNetwork } from '../../../../shared/fleet/tab-network'
import { headersOriginOf, withExtraHeaders } from '../../../../shared/fleet/tab-network-headers'

// Forca fork (LOCAL-276): the part of a tab's settings that must change single requests. CDP's
// Fetch domain pauses only requests that match our patterns, we change them, and they go on.
// Nothing here logs a request: its address and headers can hold secrets.

type Pattern = { urlPattern: string; requestStage: 'Request' }

type PausedRequest = {
  requestId: string
  request: { url: string; headers: Record<string, string> }
}

type Watch = {
  settings: FleetTabNetwork
  onMessage: (event: unknown, method: string, params: unknown, sessionId?: string) => void
}

const watchByGuest = new WeakMap<WebContents, Watch>()

/** Requests our settings change: those to the one site that gets the extra headers. */
export function fetchPatterns(settings: FleetTabNetwork): Pattern[] {
  return settings.headers.length > 0 && settings.headersOrigin
    ? [{ urlPattern: `${settings.headersOrigin}/*`, requestStage: 'Request' }]
    : []
}

function readPaused(params: unknown): PausedRequest | null {
  if (typeof params !== 'object' || params === null) {
    return null
  }
  if (!('requestId' in params) || typeof params.requestId !== 'string') {
    return null
  }
  if (!('request' in params) || typeof params.request !== 'object' || params.request === null) {
    return null
  }
  const request = params.request
  const url = 'url' in request && typeof request.url === 'string' ? request.url : ''
  const headers: Record<string, string> = {}
  if ('headers' in request && typeof request.headers === 'object' && request.headers !== null) {
    for (const [name, value] of Object.entries(request.headers)) {
      if (typeof value === 'string') {
        headers[name] = value
      }
    }
  }
  return { requestId: params.requestId, request: { url, headers } }
}

function continuePaused(guest: WebContents, settings: FleetTabNetwork, params: unknown): void {
  const paused = readPaused(params)
  if (!paused) {
    return
  }
  const addHeaders =
    settings.headers.length > 0 &&
    settings.headersOrigin !== null &&
    headersOriginOf(paused.request.url) === settings.headersOrigin
  // Every paused request must go on, changed or not, or the page waits for it forever.
  guest.debugger
    .sendCommand('Fetch.continueRequest', {
      requestId: paused.requestId,
      ...(addHeaders ? { headers: withExtraHeaders(paused.request.headers, settings.headers) } : {})
    })
    .catch(() => undefined)
}

/** Pauses the requests `settings` change, or stops pausing when none need it. */
export async function syncTabFetch(guest: WebContents, settings: FleetTabNetwork): Promise<void> {
  const patterns = fetchPatterns(settings)
  const watch = watchByGuest.get(guest)
  if (patterns.length === 0) {
    if (watch) {
      stopTabFetch(guest)
      await guest.debugger.sendCommand('Fetch.disable').catch(() => undefined)
    }
    return
  }
  if (watch) {
    watch.settings = settings
  } else {
    const next: Watch = {
      settings,
      onMessage: (_event, method, params, sessionId) => {
        // The page's own target only; frames in other processes have their own sessions.
        if (method === 'Fetch.requestPaused' && !sessionId) {
          continuePaused(guest, next.settings, params)
        }
      }
    }
    watchByGuest.set(guest, next)
    guest.debugger.on('message', next.onMessage)
  }
  await guest.debugger.sendCommand('Fetch.enable', { patterns })
}

/** Stops listening; a detached debugger has already let every paused request go. */
export function stopTabFetch(guest: WebContents): void {
  const watch = watchByGuest.get(guest)
  if (!watch) {
    return
  }
  watchByGuest.delete(guest)
  try {
    guest.debugger.off('message', watch.onMessage)
  } catch {
    // The page may be gone already.
  }
}
