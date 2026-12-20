import type { IncomingMessage, ServerResponse } from 'node:http'

// Small helpers for node:http; the service has no framework.

// The Mac keeps a share under 11 MiB of JSON (ARTIFACT_MAX_REQUEST_BYTES).
const MAX_BODY_BYTES = 11 * 1024 * 1024 + 64 * 1024

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly extra: Record<string, unknown> = {},
    readonly headers: Record<string, string> = {}
  ) {
    super(code)
  }
}

// The Mac reads the error from `code` (artifact-cloud-request.ts).
export function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {}
): void {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers
  })
  res.end(JSON.stringify(body))
}

export function sendError(res: ServerResponse, error: HttpError): void {
  sendJson(res, error.status, { code: error.code, ...error.extra }, error.headers)
}

export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
    size += buffer.length
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, 'artifact_too_large')
    }
    chunks.push(buffer)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'invalid_json')
  }
  if (!isRecord(parsed)) {
    throw new HttpError(400, 'invalid_json')
  }
  return parsed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readBearerToken(req: IncomingMessage): string | null {
  const match = /^Bearer ([^\s]+)$/.exec(req.headers.authorization ?? '')
  return match?.[1] ?? null
}

export function readHeader(req: IncomingMessage, name: string): string | null {
  const value = req.headers[name]
  return typeof value === 'string' && value.length > 0 ? value : null
}
