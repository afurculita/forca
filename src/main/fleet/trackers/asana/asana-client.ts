import { getMainHttpClient } from '../../../network/http-client'
import { ensureElectronProxyFromEnvironment } from '../../../network/proxy-settings'
import { readFetchResponseJsonWithinLimit } from '../../../../shared/network/fetch-response-body'
import { createEncryptedApiKeyFileStore } from '../../../credentials/encrypted-api-key-file-store'
import { TrackerUserError } from '../tracker-adapter'

const API = 'https://app.asana.com/api/1.0'
const TIMEOUT_MS = 30_000

const tokenStore = createEncryptedApiKeyFileStore({
  fileName: 'fleet-asana-token.enc',
  envelopePrefix: 'forca-asana-token:v1:',
  providerLabel: 'Asana',
  logScope: 'fleet-asana'
})

export const asanaToken = {
  read: () => tokenStore.read(),
  save: (token: string) => tokenStore.save(token.trim()),
  clear: () => tokenStore.clear()
}

export class AsanaAuthError extends TrackerUserError {
  override name = 'AsanaAuthError'
}

type AsanaEnvelope<T> = {
  data: T
  next_page?: { offset: string } | null
  errors?: { message: string }[]
}

export async function asanaRequest<T>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; token?: string } = {}
): Promise<AsanaEnvelope<T>> {
  const token = init.token ?? (await asanaToken.read())
  if (!token) {
    throw new AsanaAuthError('Asana is not connected. Add a personal access token in Settings.')
  }
  const url = `${API}${path}`
  const client = getMainHttpClient()
  const proxySession = client.proxySession()
  await ensureElectronProxyFromEnvironment({
    ...(proxySession ? { proxySession } : {}),
    probeUrl: url
  }).catch(() => undefined)
  const response = await client.fetch(url, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    body: init.body !== undefined ? JSON.stringify({ data: init.body }) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  const payload = await readFetchResponseJsonWithinLimit<AsanaEnvelope<T>>(response).catch(
    () => null
  )
  if (!response.ok) {
    const message = payload?.errors?.map((error) => error.message).join('; ') || response.statusText
    if (response.status === 401) {
      throw new AsanaAuthError(`Asana refused the token: ${message}`)
    }
    throw new TrackerUserError(`Asana: ${message} (HTTP ${response.status})`)
  }
  if (!payload) {
    throw new TrackerUserError('Asana sent an answer Orca could not read.')
  }
  return payload
}

/** Follows Asana's offset pages up to `max` records. */
export async function asanaList<T>(path: string, max = 1000): Promise<T[]> {
  const records: T[] = []
  let offset: string | null = null
  const join = path.includes('?') ? '&' : '?'
  do {
    const page: AsanaEnvelope<T[]> = await asanaRequest<T[]>(
      `${path}${join}limit=100${offset ? `&offset=${encodeURIComponent(offset)}` : ''}`
    )
    records.push(...page.data)
    offset = page.next_page?.offset ?? null
  } while (offset && records.length < max)
  return records.slice(0, max)
}
