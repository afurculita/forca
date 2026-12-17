import {
  fakeFetchPattern,
  fakeResponseHeaders,
  findFake,
  preflightHeaders,
  type FakeResponse
} from '../../../../shared/fleet/tab-fakes'
import type { TabHeader } from '../../../../shared/fleet/tab-network-headers'
import type { PausedRequest } from './tab-network-fetch'

// Forca fork (LOCAL-274): turns a paused request a fake answers into CDP Fetch.fulfillRequest.

type FulfillParams = {
  requestId: string
  responseCode: number
  responseHeaders: TabHeader[]
  body: string
}

export function fakeFetchPatterns(fakes: readonly FakeResponse[]): string[] {
  return [...new Set(fakes.map((fake) => fakeFetchPattern(fake.pattern)))]
}

function header(headers: Record<string, string>, name: string): string {
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name)
  return found ? found[1] : ''
}

/** The answer for `paused`, or null when no fake answers it and it should go on. */
export function fakeAnswer(
  fakes: readonly FakeResponse[],
  paused: PausedRequest
): FulfillParams | null {
  if (fakes.length === 0) {
    return null
  }
  const { url, method, headers } = paused.request
  // Only a cross-site request carries Origin; it then needs CORS permission to be read.
  const origin = header(headers, 'origin') || null
  const preflightFor =
    method.toUpperCase() === 'OPTIONS' ? header(headers, 'access-control-request-method') : ''
  if (origin && preflightFor) {
    // A preflight for a request a fake answers: allow it, as the real server may be down.
    return findFake(fakes, preflightFor, url)
      ? {
          requestId: paused.requestId,
          responseCode: 204,
          responseHeaders: preflightHeaders(
            origin,
            preflightFor,
            header(headers, 'access-control-request-headers')
          ),
          body: ''
        }
      : null
  }
  const fake = findFake(fakes, method, url)
  if (!fake) {
    return null
  }
  return {
    requestId: paused.requestId,
    responseCode: fake.status,
    responseHeaders: fakeResponseHeaders(fake, origin),
    body: Buffer.from(fake.body, 'utf8').toString('base64')
  }
}
